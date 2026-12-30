import { Body, Controller, Get, NotFoundException, Param, Post, Req, UseGuards } from '@nestjs/common';
import { createHash } from 'crypto';
import { Request } from 'express';
import { LeaseStatus, UnitStatus, withTenantContext } from '@propertyos/db';
import { CreateLeaseSchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('leases')
@UseGuards(AuthGuard, PolicyGuard)
export class LeasesController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.LEASE_READ)
  async list(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.leases };
    const leases = await withTenantContext(user.orgId!, (tx) =>
      tx.lease.findMany({
        where: { organizationId: user.orgId!, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          unit: { include: { property: true } },
          leaseTenants: { include: { tenant: true } },
        },
      }),
    );
    return { data: leases };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.LEASE_WRITE)
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateLeaseSchema))
    body: {
      unitId: string;
      tenantId: string;
      startDate: string;
      endDate: string;
      monthlyRentCents: number;
      securityDepositCents: number;
      autoRenew: boolean;
    },
  ) {
    if (isLocalDemoMode()) {
      const unit = this.demo.units.find((u) => u.id === body.unitId);
      const prop = unit ? this.demo.properties.find((p) => p.id === unit.propertyId) : null;
      const tenant = this.demo.tenants.find((t) => t.id === body.tenantId);
      const created = {
        id: `lease-${Date.now()}`,
        organizationId: user.orgId!,
        unitId: body.unitId,
        status: 'DRAFT',
        startDate: new Date(body.startDate).toISOString(),
        endDate: new Date(body.endDate).toISOString(),
        monthlyRentCents: body.monthlyRentCents,
        securityDepositCents: body.securityDepositCents,
        unit: { unitNumber: unit?.unitNumber || 'Unit', property: { name: prop?.name || 'Property' } },
        leaseTenants: [{ tenant: { fullName: tenant?.fullName || 'Tenant' } }],
      };
      this.demo.leases.unshift(created);
      return { data: created };
    }
    const lease = await withTenantContext(user.orgId!, async (tx) => {
      const created = await tx.lease.create({
        data: {
          organizationId: user.orgId!,
          unitId: body.unitId,
          status: LeaseStatus.DRAFT,
          startDate: new Date(body.startDate),
          endDate: new Date(body.endDate),
          monthlyRentCents: body.monthlyRentCents,
          securityDepositCents: body.securityDepositCents,
          autoRenew: body.autoRenew,
          leaseTenants: {
            create: {
              organizationId: user.orgId!,
              tenantId: body.tenantId,
              role: 'PRIMARY',
              rentSharePct: 100,
            },
          },
        },
        include: { leaseTenants: true },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'LEASE_CREATED',
          entityType: 'Lease',
          entityId: created.id,
        },
      });
      return created;
    });

    return { data: lease };
  }

  @Post(':id/send-signature')
  @RequirePermissions(PERMISSIONS.LEASE_SEND_SIGN)
  async sendForSignature(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const lease = this.demo.leases.find((l) => l.id === id);
      if (!lease) throw new NotFoundException('Lease not found');
      lease.status = 'PENDING_SIGNATURES';
      return { data: lease };
    }
    const updated = await withTenantContext(user.orgId!, async (tx) => {
      const lease = await tx.lease.findFirst({ where: { id, organizationId: user.orgId! } });
      if (!lease) throw new NotFoundException('Lease not found');

      const docHash = createHash('sha256')
        .update(`${lease.id}:${lease.unitId}:${lease.monthlyRentCents}:${lease.startDate.toISOString()}`)
        .digest('hex');

      const res = await tx.lease.update({
        where: { id },
        data: { status: LeaseStatus.PENDING_SIGNATURES },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'LEASE_SENT_FOR_SIGNATURE',
          entityType: 'Lease',
          entityId: id,
          afterJson: { documentSha256: docHash },
        },
      });
      return { ...res, documentSha256: docHash };
    });

    return { data: updated };
  }

  @Post(':id/sign')
  @RequirePermissions(PERMISSIONS.LEASE_READ)
  async signLease(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    if (isLocalDemoMode()) {
      const lease = this.demo.leases.find((l) => l.id === id);
      if (!lease) throw new NotFoundException('Lease not found');
      lease.status = 'ACTIVE';
      return { data: lease };
    }
    const activated = await withTenantContext(user.orgId!, async (tx) => {
      const lease = await tx.lease.findFirst({ where: { id, organizationId: user.orgId! } });
      if (!lease) throw new NotFoundException('Lease not found');

      const updated = await tx.lease.update({
        where: { id },
        data: { status: LeaseStatus.ACTIVE },
      });

      await tx.unit.update({
        where: { id: lease.unitId },
        data: { status: UnitStatus.OCCUPIED, isListed: false },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'LEASE_SIGNED_AND_ACTIVATED',
          entityType: 'Lease',
          entityId: id,
          ipAddress: req.ip,
        },
      });
      return updated;
    });

    return { data: activated };
  }

  @Post(':id/renew')
  @RequirePermissions(PERMISSIONS.LEASE_WRITE)
  async renewLease(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const prev = this.demo.leases.find((l) => l.id === id);
      if (!prev) throw new NotFoundException('Lease not found');
      prev.status = 'RENEWING';
      const created = {
        ...prev,
        id: `lease-${Date.now()}`,
        status: 'PENDING_SIGNATURES',
      };
      this.demo.leases.unshift(created);
      return { data: created };
    }
    const renewal = await withTenantContext(user.orgId!, async (tx) => {
      const prev = await tx.lease.findFirst({
        where: { id, organizationId: user.orgId! },
        include: { leaseTenants: true },
      });
      if (!prev) throw new NotFoundException('Lease not found');

      const newStart = new Date(prev.endDate);
      newStart.setDate(newStart.getDate() + 1);
      const newEnd = new Date(newStart);
      newEnd.setFullYear(newEnd.getFullYear() + 1);

      const created = await tx.lease.create({
        data: {
          organizationId: user.orgId!,
          unitId: prev.unitId,
          status: LeaseStatus.PENDING_SIGNATURES,
          startDate: newStart,
          endDate: newEnd,
          monthlyRentCents: prev.monthlyRentCents,
          securityDepositCents: prev.securityDepositCents,
          previousLeaseId: prev.id,
          leaseTenants: {
            create: prev.leaseTenants.map((lt) => ({
              organizationId: user.orgId!,
              tenantId: lt.tenantId,
              role: lt.role,
              rentSharePct: lt.rentSharePct,
            })),
          },
        },
      });

      await tx.lease.update({ where: { id: prev.id }, data: { status: LeaseStatus.RENEWING } });
      return created;
    });

    return { data: renewal };
  }
}

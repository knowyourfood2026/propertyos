import { Body, Controller, Get, NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { withTenantContext } from '@propertyos/db';
import {
  CreateOwnerSchema,
  CreateTenantSchema,
  PERMISSIONS,
  UpdateLeadStageSchema,
} from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller()
@UseGuards(AuthGuard, PolicyGuard)
export class PeopleController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('owners')
  @RequirePermissions(PERMISSIONS.OWNER_READ)
  async listOwners(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.owners.filter((o) => o.organizationId === user.orgId) };
    const owners = await withTenantContext(user.orgId!, (tx) =>
      tx.owner.findMany({
        where: { organizationId: user.orgId!, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { propertyOwners: { include: { property: true } } },
      }),
    );
    return { data: owners };
  }

  @Post('owners')
  @RequirePermissions(PERMISSIONS.OWNER_WRITE)
  async createOwner(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateOwnerSchema))
    body: { entityType: string; legalName: string; email: string; phone?: string },
  ) {
    if (isLocalDemoMode()) {
      const owner = {
        id: `own-${Date.now()}`,
        organizationId: user.orgId!,
        membershipId: null,
        entityType: body.entityType,
        legalName: body.legalName,
        email: body.email.toLowerCase(),
        phone: body.phone || '',
        payoutMethodStatus: 'PENDING',
      };
      this.demo.owners.unshift(owner);
      return { data: owner };
    }
    const owner = await withTenantContext(user.orgId!, (tx) =>
      tx.owner.create({
        data: {
          organizationId: user.orgId!,
          entityType: body.entityType,
          legalName: body.legalName,
          email: body.email.toLowerCase(),
          phone: body.phone,
        },
      }),
    );
    return { data: owner };
  }

  @Get('tenants')
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  async listTenants(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.tenants.filter((t) => t.organizationId === user.orgId) };
    const tenants = await withTenantContext(user.orgId!, (tx) =>
      tx.tenant.findMany({
        where: { organizationId: user.orgId!, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { leaseTenants: { include: { lease: { include: { unit: true } } } } },
      }),
    );
    return { data: tenants };
  }

  @Post('tenants')
  @RequirePermissions(PERMISSIONS.TENANT_WRITE)
  async createTenant(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateTenantSchema))
    body: { fullName: string; email: string; phone?: string },
  ) {
    if (isLocalDemoMode()) {
      const tenant = {
        id: `ten-${Date.now()}`,
        organizationId: user.orgId!,
        membershipId: null,
        fullName: body.fullName,
        email: body.email.toLowerCase(),
        phone: body.phone || '',
        identityVerified: false,
      };
      this.demo.tenants.unshift(tenant);
      return { data: tenant };
    }
    const tenant = await withTenantContext(user.orgId!, (tx) =>
      tx.tenant.create({
        data: {
          organizationId: user.orgId!,
          fullName: body.fullName,
          email: body.email.toLowerCase(),
          phone: body.phone,
        },
      }),
    );
    return { data: tenant };
  }

  @Patch('owners/:id')
  @RequirePermissions(PERMISSIONS.OWNER_WRITE)
  async updateOwner(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body() body: { legalName?: string; email?: string; payoutMethodStatus?: string },
  ) {
    if (isLocalDemoMode()) {
      const owner = this.demo.owners.find((o) => o.id === id && o.organizationId === user.orgId);
      if (!owner) throw new NotFoundException('Owner not found');
      if (body.legalName) owner.legalName = body.legalName;
      if (body.email) owner.email = body.email;
      if (body.payoutMethodStatus) owner.payoutMethodStatus = body.payoutMethodStatus;
      this.demo.logAudit(user.orgId!, 'OWNER_UPDATED', 'Owner');
      return { data: owner };
    }
    const updated = await withTenantContext(user.orgId!, (tx) =>
      tx.owner.update({ where: { id }, data: body }),
    );
    return { data: updated };
  }

  @Patch('tenants/:id')
  @RequirePermissions(PERMISSIONS.TENANT_WRITE)
  async updateTenant(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body() body: { fullName?: string; email?: string; phone?: string; identityVerified?: boolean },
  ) {
    if (isLocalDemoMode()) {
      const tenant = this.demo.tenants.find((t) => t.id === id && t.organizationId === user.orgId);
      if (!tenant) throw new NotFoundException('Tenant not found');
      if (body.fullName) tenant.fullName = body.fullName;
      if (body.email) tenant.email = body.email;
      if (body.phone !== undefined) tenant.phone = body.phone;
      if (body.identityVerified !== undefined) tenant.identityVerified = body.identityVerified;
      this.demo.logAudit(user.orgId!, 'TENANT_UPDATED', 'Tenant');
      return { data: tenant };
    }
    const updated = await withTenantContext(user.orgId!, (tx) =>
      tx.tenant.update({ where: { id }, data: body }),
    );
    return { data: updated };
  }

  @Get('crm/leads')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async listLeads(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.crmLeads.filter((l) => l.organizationId === user.orgId) };
    const leads = await withTenantContext(user.orgId!, (tx) =>
      tx.crmLead.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { createdAt: 'desc' },
      }),
    );
    return { data: leads };
  }

  @Patch('crm/leads/:id/stage')
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async updateLeadStage(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateLeadStageSchema)) body: { stage: string },
  ) {
    if (isLocalDemoMode()) {
      const lead = this.demo.crmLeads.find((l) => l.id === id && l.organizationId === user.orgId);
      if (!lead) throw new NotFoundException('Lead not found');
      lead.stage = body.stage;
      return { data: lead };
    }
    const updated = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.crmLead.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!existing) throw new NotFoundException('Lead not found');
      return tx.crmLead.update({ where: { id }, data: { stage: body.stage } });
    });
    return { data: updated };
  }
}

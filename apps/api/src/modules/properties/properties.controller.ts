import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PropertyType, withTenantContext } from '@propertyos/db';
import {
  AssignPropertyOwnerSchema,
  CreatePropertySchema,
  CreateUnitSchema,
  PERMISSIONS,
} from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('properties')
@UseGuards(AuthGuard, PolicyGuard)
export class PropertiesController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async list(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      const items = this.demo.properties
        .filter((p) => p.organizationId === user.orgId && !p.deletedAt)
        .map((p) => ({
          ...p,
          units: this.demo.units.filter((u) => u.propertyId === p.id && !u.deletedAt),
          propertyOwners: [],
        }));
      return { data: items };
    }
    const items = await withTenantContext(user.orgId!, (tx) =>
      tx.property.findMany({
        where: { organizationId: user.orgId!, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: {
          units: { where: { deletedAt: null } },
          propertyOwners: { include: { owner: true } },
        },
      }),
    );
    return { data: items };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreatePropertySchema))
    body: {
      code: string;
      name: string;
      propertyType: PropertyType;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      zipCode: string;
    },
  ) {
    if (isLocalDemoMode()) {
      const bodyAny = body as unknown as { description?: string; images?: string[] };
      const imgs =
        bodyAny.images && bodyAny.images.length > 0
          ? bodyAny.images
          : ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'];
      const prop = {
        id: `prop-${Date.now()}`,
        organizationId: user.orgId!,
        code: body.code,
        name: body.name,
        propertyType: body.propertyType,
        addressLine1: body.addressLine1,
        city: body.city,
        state: body.state.toUpperCase(),
        zipCode: body.zipCode,
        status: 'ACTIVE',
        deletedAt: null,
        description: bodyAny.description || '',
        imageUrl: imgs[0],
        images: imgs,
      };
      this.demo.properties.unshift(prop);
      this.demo.logAudit(user.orgId!, 'PROPERTY_CREATED', 'Property');
      return { data: { ...prop, units: [] } };
    }
    const created = await withTenantContext(user.orgId!, async (tx) => {
      const sub = await tx.subscription.findFirst({
        where: { organizationId: user.orgId! },
        include: { plan: true },
      });
      const currentCount = await tx.property.count({
        where: { organizationId: user.orgId!, deletedAt: null },
      });
      if (sub?.plan.maxProperties && currentCount >= sub.plan.maxProperties) {
        throw new ForbiddenException(
          `Plan limit reached (${sub.plan.maxProperties} properties). Upgrade your subscription.`,
        );
      }

      const bodyAny = body as unknown as { description?: string; images?: string[] };
      const prop = await tx.property.create({
        data: {
          organizationId: user.orgId!,
          code: body.code,
          name: body.name,
          propertyType: body.propertyType,
          addressLine1: body.addressLine1,
          addressLine2: body.addressLine2,
          city: body.city,
          state: body.state.toUpperCase(),
          zipCode: body.zipCode,
          description: bodyAny.description,
          imagesJson: bodyAny.images ?? [],
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'PROPERTY_CREATED',
          entityType: 'Property',
          entityId: prop.id,
          afterJson: body as object,
        },
      });
      return prop;
    });
    return { data: created };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async updateProperty(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string; images?: string[] },
  ) {
    if (isLocalDemoMode()) {
      const prop = this.demo.properties.find((p) => p.id === id && p.organizationId === user.orgId);
      if (!prop) throw new NotFoundException('Property not found');
      if (body.name) prop.name = body.name;
      if (body.description !== undefined) prop.description = body.description;
      if (body.images && body.images.length > 0) {
        prop.images = body.images;
        prop.imageUrl = body.images[0];
      }
      this.demo.logAudit(user.orgId!, 'PROPERTY_UPDATED', 'Property');
      return { data: prop };
    }
    const updated = await withTenantContext(user.orgId!, (tx) =>
      tx.property.update({
        where: { id },
        data: {
          ...(body.name ? { name: body.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.images ? { imagesJson: body.images } : {}),
        },
      }),
    );
    return { data: updated };
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async getOne(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const prop = this.demo.properties.find((p) => p.id === id && p.organizationId === user.orgId && !p.deletedAt);
      if (!prop) throw new NotFoundException('Property not found');
      return { data: { ...prop, units: this.demo.units.filter((u) => u.propertyId === id && !u.deletedAt) } };
    }
    const prop = await withTenantContext(user.orgId!, (tx) =>
      tx.property.findFirst({
        where: { id, organizationId: user.orgId!, deletedAt: null },
        include: {
          buildings: true,
          units: { where: { deletedAt: null } },
          propertyOwners: { include: { owner: true } },
        },
      }),
    );
    if (!prop) throw new NotFoundException('Property not found');
    return { data: prop };
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async softDelete(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    const prop = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.property.findFirst({
        where: { id, organizationId: user.orgId!, deletedAt: null },
      });
      if (!existing) throw new NotFoundException('Property not found');
      const archived = await tx.property.update({
        where: { id },
        data: { deletedAt: new Date(), status: 'ARCHIVED' },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'PROPERTY_ARCHIVED',
          entityType: 'Property',
          entityId: id,
        },
      });
      return archived;
    });
    return { data: prop };
  }

  @Post(':id/units')
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async addUnit(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') propertyId: string,
    @Body(new ZodValidationPipe(CreateUnitSchema))
    body: {
      unitNumber: string;
      bedrooms: number;
      bathrooms: number;
      sqft: number;
      marketRentCents: number;
      securityDepositCents: number;
      isListed: boolean;
    },
  ) {
    if (isLocalDemoMode()) {
      const prop = this.demo.properties.find((p) => p.id === propertyId && p.organizationId === user.orgId && !p.deletedAt);
      if (!prop) throw new NotFoundException('Property not found');
      const unit = {
        id: `unit-${Date.now()}`,
        organizationId: user.orgId!,
        propertyId,
        unitNumber: body.unitNumber,
        bedrooms: body.bedrooms,
        bathrooms: body.bathrooms,
        sqft: body.sqft,
        marketRentCents: body.marketRentCents,
        securityDepositCents: body.securityDepositCents,
        status: 'VACANT_READY',
        isListed: body.isListed,
        deletedAt: null,
      };
      this.demo.units.push(unit);
      this.demo.logAudit(user.orgId!, 'UNIT_CREATED', 'Unit');
      return { data: unit };
    }
    const unit = await withTenantContext(user.orgId!, async (tx) => {
      const prop = await tx.property.findFirst({
        where: { id: propertyId, organizationId: user.orgId!, deletedAt: null },
      });
      if (!prop) throw new NotFoundException('Property not found');
      return tx.unit.create({
        data: {
          organizationId: user.orgId!,
          propertyId,
          unitNumber: body.unitNumber,
          bedrooms: body.bedrooms,
          bathrooms: body.bathrooms,
          sqft: body.sqft,
          marketRentCents: body.marketRentCents,
          securityDepositCents: body.securityDepositCents,
          isListed: body.isListed,
        },
      });
    });
    return { data: unit };
  }

  @Patch(':id/units/:unitId/listing')
  @RequirePermissions(PERMISSIONS.PROPERTY_WRITE)
  async toggleUnitListing(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') propertyId: string,
    @Param('unitId') unitId: string,
    @Body() body: { isListed: boolean },
  ) {
    if (isLocalDemoMode()) {
      const unit = this.demo.units.find((u) => u.id === unitId && u.propertyId === propertyId);
      if (!unit) throw new NotFoundException('Unit not found');
      unit.isListed = Boolean(body.isListed);
      return { data: unit };
    }
    const updated = await withTenantContext(user.orgId!, async (tx) => {
      const unit = await tx.unit.findFirst({
        where: { id: unitId, propertyId, organizationId: user.orgId!, deletedAt: null },
      });
      if (!unit) throw new NotFoundException('Unit not found');
      return tx.unit.update({ where: { id: unitId }, data: { isListed: Boolean(body.isListed) } });
    });
    return { data: updated };
  }

  @Post(':id/owners')
  @RequirePermissions(PERMISSIONS.OWNER_WRITE)
  async assignOwner(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') propertyId: string,
    @Body(new ZodValidationPipe(AssignPropertyOwnerSchema))
    body: {
      ownerId: string;
      ownershipPct: number;
      managementFeePct: number;
      placementFeePct: number;
      maintenanceApprovalLimitCents: number;
    },
  ) {
    const link = await withTenantContext(user.orgId!, (tx) =>
      tx.propertyOwner.upsert({
        where: { propertyId_ownerId: { propertyId, ownerId: body.ownerId } },
        update: {
          ownershipPct: body.ownershipPct,
          managementFeePct: body.managementFeePct,
          placementFeePct: body.placementFeePct,
          maintenanceApprovalLimitCents: body.maintenanceApprovalLimitCents,
        },
        create: {
          organizationId: user.orgId!,
          propertyId,
          ownerId: body.ownerId,
          ownershipPct: body.ownershipPct,
          managementFeePct: body.managementFeePct,
          placementFeePct: body.placementFeePct,
          maintenanceApprovalLimitCents: body.maintenanceApprovalLimitCents,
        },
      }),
    );
    return { data: link };
  }
}

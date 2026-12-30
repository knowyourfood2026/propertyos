import { Body, Controller, Get, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { InspectionType, withTenantContext } from '@propertyos/db';
import { CreateInspectionSchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('inspections')
@UseGuards(AuthGuard, PolicyGuard)
export class InspectionsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async list(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.inspections };
    const items = await withTenantContext(user.orgId!, (tx) =>
      tx.inspection.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { scheduledAt: 'desc' },
      }),
    );
    return { data: items };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.INSPECTION_WRITE)
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateInspectionSchema))
    body: { propertyId: string; unitId: string; type: InspectionType; scheduledAt: string },
  ) {
    if (isLocalDemoMode()) {
      const item = {
        id: `insp-${Date.now()}`,
        organizationId: user.orgId!,
        type: body.type,
        status: 'SCHEDULED',
        scheduledAt: new Date(body.scheduledAt).toISOString(),
      };
      this.demo.inspections.unshift(item);
      return { data: item };
    }
    const item = await withTenantContext(user.orgId!, (tx) =>
      tx.inspection.create({
        data: {
          organizationId: user.orgId!,
          propertyId: body.propertyId,
          unitId: body.unitId,
          type: body.type,
          scheduledAt: new Date(body.scheduledAt),
        },
      }),
    );
    return { data: item };
  }

  @Post(':id/complete')
  @RequirePermissions(PERMISSIONS.INSPECTION_WRITE)
  async complete(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const item = this.demo.inspections.find((i) => i.id === id);
      if (!item) throw new NotFoundException('Inspection not found');
      item.status = 'COMPLETED';
      return { data: item };
    }
    const item = await withTenantContext(user.orgId!, (tx) =>
      tx.inspection.update({
        where: { id },
        data: { status: 'COMPLETED', completedAt: new Date() },
      }),
    );
    return { data: item };
  }
}

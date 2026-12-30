import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { withTenantContext } from '@propertyos/db';
import { CreateVendorSchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller()
@UseGuards(AuthGuard, PolicyGuard)
export class VendorsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('vendors')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async listVendors(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return { data: this.demo.vendors.filter((v) => !v.deletedAt) };
    }
    const vendors = await withTenantContext(user.orgId!, (tx) =>
      tx.vendor.findMany({
        where: { organizationId: user.orgId!, deletedAt: null },
        orderBy: { companyName: 'asc' },
      }),
    );
    return { data: vendors };
  }

  @Post('vendors')
  @RequirePermissions(PERMISSIONS.VENDOR_MANAGE)
  async createVendor(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateVendorSchema))
    body: {
      companyName: string;
      contactName: string;
      email: string;
      phone: string;
      serviceCategories: string[];
      serviceZips: string[];
      w9OnFile: boolean;
    },
  ) {
    if (isLocalDemoMode()) {
      const v = {
        id: `ven-${Date.now()}`,
        organizationId: user.orgId!,
        companyName: body.companyName,
        contactName: body.contactName,
        email: body.email.toLowerCase(),
        phone: body.phone,
        w9OnFile: body.w9OnFile,
        status: 'ACTIVE' as const,
        deletedAt: null,
      };
      this.demo.vendors.unshift(v);
      return { data: v };
    }
    const vendor = await withTenantContext(user.orgId!, (tx) =>
      tx.vendor.create({
        data: {
          organizationId: user.orgId!,
          companyName: body.companyName,
          contactName: body.contactName,
          email: body.email.toLowerCase(),
          phone: body.phone,
          serviceCategories: body.serviceCategories,
          serviceZips: body.serviceZips,
          w9OnFile: body.w9OnFile,
        },
      }),
    );
    return { data: vendor };
  }

  @Patch('vendors/:id')
  @RequirePermissions(PERMISSIONS.VENDOR_MANAGE)
  async updateVendor(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body()
    body: {
      companyName?: string;
      contactName?: string;
      email?: string;
      phone?: string;
      w9OnFile?: boolean;
      status?: 'ACTIVE' | 'PAUSED' | 'SUSPENDED';
    },
  ) {
    if (isLocalDemoMode()) {
      const v = this.demo.vendors.find((item) => item.id === id && !item.deletedAt);
      if (!v) throw new NotFoundException('Vendor not found');
      if (body.companyName !== undefined) v.companyName = body.companyName;
      if (body.contactName !== undefined) v.contactName = body.contactName;
      if (body.email !== undefined) v.email = body.email;
      if (body.phone !== undefined) v.phone = body.phone;
      if (body.w9OnFile !== undefined) v.w9OnFile = body.w9OnFile;
      if (body.status !== undefined) v.status = body.status;
      return { data: v };
    }
    const vendor = await withTenantContext(user.orgId!, (tx) =>
      tx.vendor.update({
        where: { id },
        data: {
          ...(body.companyName ? { companyName: body.companyName } : {}),
          ...(body.contactName ? { contactName: body.contactName } : {}),
          ...(body.email ? { email: body.email } : {}),
          ...(body.phone ? { phone: body.phone } : {}),
          ...(body.w9OnFile !== undefined ? { w9OnFile: body.w9OnFile } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
        },
      }),
    );
    return { data: vendor };
  }

  @Delete('vendors/:id')
  @RequirePermissions(PERMISSIONS.VENDOR_MANAGE)
  async archiveVendor(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const v = this.demo.vendors.find((item) => item.id === id && !item.deletedAt);
      if (!v) throw new NotFoundException('Vendor not found');
      v.deletedAt = new Date();
      return { data: v };
    }
    const vendor = await withTenantContext(user.orgId!, (tx) =>
      tx.vendor.update({ where: { id }, data: { deletedAt: new Date() } }),
    );
    return { data: vendor };
  }

  @Get('portal/vendor/overview')
  async vendorPortalOverview(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return { data: { workOrders: this.demo.maintenanceRequests.flatMap((m) => m.workOrders) } };
    }
    return withTenantContext(user.orgId!, async (tx) => {
      const workOrders = await tx.workOrder.findMany({
        where: { organizationId: user.orgId! },
        include: { maintenanceRequest: true },
        orderBy: { id: 'desc' },
      });
      return { data: { workOrders } };
    });
  }
}

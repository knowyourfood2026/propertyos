import { Controller, Get, UseGuards } from '@nestjs/common';
import { withTenantContext } from '@propertyos/db';
import { AuthGuard, CurrentUser } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('portal')
@UseGuards(AuthGuard)
export class PortalsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('owner/overview')
  async getOwnerOverview(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return {
        data: {
          owner: this.demo.owners[0],
          properties: this.demo.properties.map((p) => ({
            ...p,
            units: this.demo.units.filter((u) => u.propertyId === p.id),
          })),
          pendingApprovals: this.demo.maintenanceRequests.flatMap((m) => m.workOrders),
        },
      };
    }
    return withTenantContext(user.orgId!, async (tx) => {
      const owner = await tx.owner.findFirst({
        where: { organizationId: user.orgId!, membershipId: user.membershipId ?? undefined, deletedAt: null },
        include: {
          propertyOwners: {
            include: {
              property: {
                include: { units: { include: { leases: { where: { status: 'ACTIVE' } } } } },
              },
            },
          },
        },
      });

      const pendingApprovals = await tx.workOrder.findMany({
        where: { organizationId: user.orgId!, status: 'ESTIMATE_SUBMITTED' },
        include: { maintenanceRequest: true },
      });

      return {
        data: {
          owner,
          properties: owner?.propertyOwners.map((po) => po.property) ?? [],
          pendingApprovals,
        },
      };
    });
  }

  @Get('tenant/overview')
  async getTenantOverview(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return {
        data: {
          tenant: this.demo.tenants[0],
          leases: this.demo.leases,
          maintenanceRequests: this.demo.maintenanceRequests,
        },
      };
    }
    return withTenantContext(user.orgId!, async (tx) => {
      const tenant = await tx.tenant.findFirst({
        where: { organizationId: user.orgId!, membershipId: user.membershipId ?? undefined, deletedAt: null },
        include: {
          leaseTenants: {
            include: {
              lease: {
                include: { unit: { include: { property: true } } },
              },
            },
          },
        },
      });

      const maintenanceRequests = await tx.maintenanceRequest.findMany({
        where: { organizationId: user.orgId!, reportedByUserId: user.sub },
        orderBy: { createdAt: 'desc' },
      });

      return {
        data: {
          tenant,
          leases: tenant?.leaseTenants.map((lt) => lt.lease) ?? [],
          maintenanceRequests,
        },
      };
    });
  }
}

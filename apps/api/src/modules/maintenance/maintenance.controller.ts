import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  JournalSourceType,
  JournalStatus,
  MaintenancePriority,
  MaintenanceStatus,
  WorkOrderStatus,
  withTenantContext,
} from '@propertyos/db';
import {
  CreateMaintenanceRequestSchema,
  CreateWorkOrderSchema,
  PERMISSIONS,
  SubmitEstimateSchema,
} from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller()
@UseGuards(AuthGuard, PolicyGuard)
export class MaintenanceController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('maintenance-requests')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  async listRequests(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.maintenanceRequests };
    const items = await withTenantContext(user.orgId!, (tx) =>
      tx.maintenanceRequest.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { createdAt: 'desc' },
        include: { workOrders: true },
      }),
    );
    return { data: items };
  }

  @Post('maintenance-requests')
  async createRequest(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateMaintenanceRequestSchema))
    body: {
      propertyId: string;
      unitId: string;
      category: string;
      priority: MaintenancePriority;
      title: string;
      description: string;
      entryPermission: boolean;
    },
  ) {
    if (isLocalDemoMode()) {
      const req = {
        id: `mr-${Date.now()}`,
        organizationId: user.orgId!,
        propertyId: body.propertyId,
        unitId: body.unitId,
        title: body.title,
        category: body.category,
        priority: body.priority,
        status: 'NEW',
        workOrders: [],
      };
      this.demo.maintenanceRequests.unshift(req);
      return { data: req };
    }
    const req = await withTenantContext(user.orgId!, (tx) =>
      tx.maintenanceRequest.create({
        data: {
          organizationId: user.orgId!,
          propertyId: body.propertyId,
          unitId: body.unitId,
          reportedByUserId: user.sub,
          category: body.category,
          priority: body.priority,
          title: body.title,
          description: body.description,
          entryPermission: body.entryPermission,
          status: MaintenanceStatus.NEW,
        },
      }),
    );
    return { data: req };
  }

  @Post('maintenance-requests/:id/work-orders')
  @RequirePermissions(PERMISSIONS.MAINTENANCE_ASSIGN)
  async createWorkOrder(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreateWorkOrderSchema))
    body: { vendorId?: string; scheduledAt?: string },
  ) {
    if (isLocalDemoMode()) {
      const mr = this.demo.maintenanceRequests.find((m) => m.id === id);
      if (!mr) throw new NotFoundException('Maintenance request not found');
      const wo = {
        id: `wo-${Date.now()}`,
        status: 'OPEN',
        estimateAmountCents: null as number | null,
        maintenanceRequest: { title: mr.title, priority: mr.priority, category: mr.category },
      };
      mr.status = 'ASSIGNED';
      mr.workOrders.push(wo as never);
      return { data: wo };
    }
    const wo = await withTenantContext(user.orgId!, async (tx) => {
      const mr = await tx.maintenanceRequest.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!mr) throw new NotFoundException('Maintenance request not found');

      const created = await tx.workOrder.create({
        data: {
          organizationId: user.orgId!,
          maintenanceRequestId: id,
          vendorId: body.vendorId,
          status: WorkOrderStatus.OPEN,
          scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
        },
      });

      await tx.maintenanceRequest.update({
        where: { id },
        data: { status: MaintenanceStatus.ASSIGNED },
      });
      return created;
    });
    return { data: wo };
  }

  private findDemoWo(id: string) {
    for (const mr of this.demo.maintenanceRequests) {
      const wo = mr.workOrders.find((w) => w.id === id);
      if (wo) return { mr, wo };
    }
    return null;
  }

  @Post('work-orders/:id/accept')
  async acceptWorkOrder(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.status = 'ACCEPTED';
      return { data: found.wo };
    }
    const wo = await withTenantContext(user.orgId!, (tx) =>
      tx.workOrder.update({ where: { id }, data: { status: WorkOrderStatus.ACCEPTED } }),
    );
    return { data: wo };
  }

  @Post('work-orders/:id/reject')
  async rejectWorkOrder(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.status = 'REJECTED';
      return { data: found.wo };
    }
    const wo = await withTenantContext(user.orgId!, (tx) =>
      tx.workOrder.update({ where: { id }, data: { status: WorkOrderStatus.REJECTED } }),
    );
    return { data: wo };
  }

  @Post('work-orders/:id/estimate')
  async submitEstimate(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(SubmitEstimateSchema)) body: { estimateAmountCents: number },
  ) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.estimateAmountCents = body.estimateAmountCents;
      found.wo.status = 'ESTIMATE_SUBMITTED';
      return { data: found.wo };
    }
    const wo = await withTenantContext(user.orgId!, (tx) =>
      tx.workOrder.update({
        where: { id },
        data: {
          estimateAmountCents: body.estimateAmountCents,
          status: WorkOrderStatus.ESTIMATE_SUBMITTED,
        },
      }),
    );
    return { data: wo };
  }

  @Post('work-orders/:id/approve-owner')
  @RequirePermissions(PERMISSIONS.ESTIMATE_APPROVE)
  async approveEstimate(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.status = 'OWNER_APPROVED';
      this.demo.logAudit(user.orgId!, 'WORK_ORDER_OWNER_APPROVED', 'WorkOrder');
      return { data: found.wo };
    }
    const wo = await withTenantContext(user.orgId!, async (tx) => {
      const updated = await tx.workOrder.update({
        where: { id },
        data: {
          status: WorkOrderStatus.OWNER_APPROVED,
          ownerApprovedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'WORK_ORDER_OWNER_APPROVED',
          entityType: 'WorkOrder',
          entityId: id,
        },
      });
      return updated;
    });
    return { data: wo };
  }

  @Post('work-orders/:id/reject-owner')
  @RequirePermissions(PERMISSIONS.ESTIMATE_APPROVE)
  async rejectEstimate(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.status = 'REJECTED';
      this.demo.logAudit(user.orgId!, 'WORK_ORDER_OWNER_REJECTED', 'WorkOrder');
      return { data: found.wo };
    }
    const wo = await withTenantContext(user.orgId!, (tx) =>
      tx.workOrder.update({ where: { id }, data: { status: WorkOrderStatus.REJECTED } }),
    );
    return { data: wo };
  }

  @Post('work-orders/:id/complete')
  async completeWorkOrder(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const found = this.findDemoWo(id);
      if (!found) throw new NotFoundException('Work order not found');
      found.wo.status = 'WORK_DONE';
      found.mr.status = 'COMPLETED';
      if (found.wo.estimateAmountCents && found.wo.estimateAmountCents > 0) {
        const exp = this.demo.accounts.find((a) => a.code === '5100');
        const ap = this.demo.accounts.find((a) => a.code === '2300');
        if (exp && ap) {
          this.demo.journalEntries.unshift({
            id: `je-${Date.now()}`,
            organizationId: user.orgId!,
            entryNumber: `JE-WO-${Date.now().toString(36).toUpperCase()}`,
            entryDate: new Date().toISOString(),
            description: `Maintenance completed: ${found.mr.title}`,
            sourceType: 'VENDOR_BILL',
            status: 'POSTED',
            reversesEntryId: null,
            lines: [
              { id: `l-d-${Date.now()}`, debitCents: found.wo.estimateAmountCents, creditCents: 0, account: { code: exp.code, name: exp.name } },
              { id: `l-c-${Date.now()}`, debitCents: 0, creditCents: found.wo.estimateAmountCents, account: { code: ap.code, name: ap.name } },
            ],
          });
        }
      }
      return { data: found.wo };
    }

    const wo = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.workOrder.findFirst({
        where: { id, organizationId: user.orgId! },
        include: { maintenanceRequest: true },
      });
      if (!existing) throw new NotFoundException('Work order not found');

      const completed = await tx.workOrder.update({
        where: { id },
        data: { status: WorkOrderStatus.WORK_DONE, completedAt: new Date() },
      });

      await tx.maintenanceRequest.update({
        where: { id: existing.maintenanceRequestId },
        data: { status: MaintenanceStatus.COMPLETED },
      });

      if (existing.estimateAmountCents && existing.estimateAmountCents > 0) {
        const expenseAcc = await tx.account.findFirst({
          where: { organizationId: user.orgId!, code: '5100' },
        });
        const apAcc = await tx.account.findFirst({
          where: { organizationId: user.orgId!, code: '2300' },
        });
        if (expenseAcc && apAcc) {
          const now = new Date();
          const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
          await tx.journalEntry.create({
            data: {
              organizationId: user.orgId!,
              entryNumber: `JE-WO-${Date.now().toString(36).toUpperCase()}`,
              entryDate: now,
              accountingPeriod: period,
              description: `Maintenance completed: ${existing.maintenanceRequest.title}`,
              sourceType: JournalSourceType.VENDOR_BILL,
              sourceId: existing.id,
              status: JournalStatus.POSTED,
              postedBy: user.sub,
              postedAt: now,
              lines: {
                create: [
                  {
                    organizationId: user.orgId!,
                    accountId: expenseAcc.id,
                    propertyId: existing.maintenanceRequest.propertyId,
                    vendorId: existing.vendorId,
                    debitCents: BigInt(existing.estimateAmountCents),
                    creditCents: BigInt(0),
                  },
                  {
                    organizationId: user.orgId!,
                    accountId: apAcc.id,
                    propertyId: existing.maintenanceRequest.propertyId,
                    vendorId: existing.vendorId,
                    debitCents: BigInt(0),
                    creditCents: BigInt(existing.estimateAmountCents),
                  },
                ],
              },
            },
          });
        }
      }

      return completed;
    });

    return { data: wo };
  }
}

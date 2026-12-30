import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApplicationStatus, withTenantContext } from '@propertyos/db';
import { DecideApplicationSchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('applications')
@UseGuards(AuthGuard, PolicyGuard)
export class ApplicationsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TENANT_READ)
  async list(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.applications };
    const apps = await withTenantContext(user.orgId!, (tx) =>
      tx.application.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { createdAt: 'desc' },
        include: { screeningRecords: { select: { id: true, creditStatus: true, evictionStatus: true, backgroundStatus: true, adverseActionSentAt: true } } },
      }),
    );
    return { data: apps };
  }

  @Post(':id/screening/order')
  @RequirePermissions(PERMISSIONS.APPLICATION_DECIDE)
  async orderScreening(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const app = this.demo.applications.find((a) => a.id === id && a.organizationId === user.orgId);
      if (!app) throw new NotFoundException('Application not found');
      if (!app.fcraConsentSignedAt) {
        throw new BadRequestException('FCRA compliance violation: Applicant screening consent has not been signed.');
      }
      const screening = {
        id: `scr-${Date.now()}`,
        creditStatus: 'PASS_TIER_A',
        evictionStatus: 'CLEAR',
        backgroundStatus: 'CLEAR',
        adverseActionSentAt: null,
      };
      app.screeningRecords.push(screening);
      app.status = 'UNDER_REVIEW';
      return { data: screening };
    }
    const record = await withTenantContext(user.orgId!, async (tx) => {
      const app = await tx.application.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!app) throw new NotFoundException('Application not found');
      if (!app.fcraConsentSignedAt) {
        throw new BadRequestException(
          'FCRA compliance violation: Applicant screening consent has not been signed.',
        );
      }

      const purgeAfter = new Date();
      purgeAfter.setDate(purgeAfter.getDate() + 90);

      const screening = await tx.screeningRecord.create({
        data: {
          organizationId: user.orgId!,
          applicationId: id,
          provider: 'SANDBOX',
          externalReportId: `SCR-${Date.now().toString(36).toUpperCase()}`,
          creditStatus: 'PASS_TIER_A',
          evictionStatus: 'CLEAR',
          backgroundStatus: 'CLEAR',
          purgeAfterAt: purgeAfter,
        },
      });

      await tx.application.update({
        where: { id },
        data: { status: ApplicationStatus.UNDER_REVIEW },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'FCRA_SCREENING_ORDERED',
          entityType: 'Application',
          entityId: id,
        },
      });

      return screening;
    });

    return { data: record };
  }

  @Get(':id/screening')
  @RequirePermissions(PERMISSIONS.SCREENING_VIEW_RAW)
  async getScreening(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    const records = await withTenantContext(user.orgId!, (tx) =>
      tx.screeningRecord.findMany({
        where: { applicationId: id, organizationId: user.orgId! },
      }),
    );
    return { data: records };
  }

  @Post(':id/decide')
  @RequirePermissions(PERMISSIONS.APPLICATION_DECIDE)
  async decide(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(DecideApplicationSchema))
    body: { decision: 'APPROVED' | 'DENIED'; decisionReasonCode?: string; decisionNotes?: string },
  ) {
    if (body.decision === 'DENIED' && !body.decisionReasonCode) {
      throw new BadRequestException(
        'Fair Housing & FCRA compliance: decisionReasonCode is required when denying an application.',
      );
    }

    if (isLocalDemoMode()) {
      const app = this.demo.applications.find((a) => a.id === id && a.organizationId === user.orgId);
      if (!app) throw new NotFoundException('Application not found');
      app.status = body.decision;
      app.decisionReasonCode = body.decisionReasonCode ?? null;
      if (body.decision === 'DENIED') {
        app.screeningRecords.forEach((s) => {
          s.adverseActionSentAt = new Date().toISOString();
        });
      }
      return { data: app };
    }

    const updated = await withTenantContext(user.orgId!, async (tx) => {
      const app = await tx.application.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!app) throw new NotFoundException('Application not found');

      const result = await tx.application.update({
        where: { id },
        data: {
          status:
            body.decision === 'APPROVED' ? ApplicationStatus.APPROVED : ApplicationStatus.DENIED,
          decisionReasonCode: body.decisionReasonCode,
          decisionNotes: body.decisionNotes,
          decidedBy: user.sub,
          decidedAt: new Date(),
        },
      });

      if (body.decision === 'DENIED') {
        await tx.screeningRecord.updateMany({
          where: { applicationId: id, organizationId: user.orgId! },
          data: {
            adverseActionSentAt: new Date(),
            adverseActionMethod: 'EMAIL_AND_PORTAL',
          },
        });
      }

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: `APPLICATION_${body.decision}`,
          entityType: 'Application',
          entityId: id,
          afterJson: body as object,
        },
      });

      return result;
    });

    return { data: updated };
  }
}

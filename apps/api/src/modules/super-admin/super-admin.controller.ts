import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { OrganizationStatus, prisma, SupportGrantStatus } from '@propertyos/db';
import { AuthGuard, CurrentUser, SuperAdminGuard } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('super-admin')
@UseGuards(AuthGuard, SuperAdminGuard)
export class SuperAdminController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('metrics')
  async getMetrics() {
    if (isLocalDemoMode()) {
      const mrrCents = 34900;
      return {
        data: {
          totalOrganizations: this.demo.organizations.length,
          activeSubscriptions: this.demo.organizations.length,
          mrrCents,
          arrCents: mrrCents * 12,
          totalUsers: this.demo.users.length,
          totalProperties: this.demo.properties.length,
        },
      };
    }

    const [totalOrgs, activeSubs, totalUsers, totalProperties] = await Promise.all([
      prisma.organization.count({ where: { deletedAt: null } }),
      prisma.subscription.findMany({
        where: { status: { in: ['ACTIVE', 'TRIALING'] } },
        include: { plan: true },
      }),
      prisma.user.count(),
      prisma.property.count({ where: { deletedAt: null } }),
    ]);

    const mrrCents = activeSubs.reduce((sum, s) => {
      if (s.status === 'TRIALING') return sum;
      return sum + (s.billingCycle === 'ANNUAL' ? Math.round(s.plan.annualPriceCents / 12) : s.plan.monthlyPriceCents);
    }, 0);

    return {
      data: {
        totalOrganizations: totalOrgs,
        activeSubscriptions: activeSubs.length,
        mrrCents,
        arrCents: mrrCents * 12,
        totalUsers,
        totalProperties,
      },
    };
  }

  @Get('companies')
  async listCompanies() {
    if (isLocalDemoMode()) {
      return {
        data: this.demo.organizations.map((o) => ({
          ...o,
          _count: {
            memberships: this.demo.memberships.filter((m) => m.organizationId === o.id).length,
            properties: this.demo.properties.filter((p) => p.organizationId === o.id).length,
          },
        })),
      };
    }

    const companies = await prisma.organization.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        subscriptions: { include: { plan: true }, take: 1 },
        _count: { select: { memberships: true, properties: true } },
      },
    });
    return { data: companies };
  }

  @Patch('companies/:id/status')
  async updateCompanyStatus(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id') id: string,
    @Body() body: { status: OrganizationStatus },
  ) {
    const org = await prisma.organization.update({
      where: { id },
      data: { status: body.status },
    });
    await prisma.auditLog.create({
      data: {
        organizationId: id,
        actorUserId: user.sub,
        action: 'SUPER_ADMIN_COMPANY_STATUS_CHANGED',
        entityType: 'Organization',
        entityId: id,
        afterJson: { status: body.status },
      },
    });
    return { data: org };
  }

  @Post('support-grants')
  async requestSupportGrant(
    @CurrentUser() user: AccessTokenPayload,
    @Body() body: { organizationId: string; reason: string; durationMinutes?: number },
  ) {
    const expiresAt = new Date(Date.now() + (body.durationMinutes ?? 120) * 60 * 1000);
    if (isLocalDemoMode()) {
      const grant = {
        id: `grant-${Date.now()}`,
        organizationId: body.organizationId,
        reason: body.reason,
        status: 'PENDING',
        expiresAt: expiresAt.toISOString(),
      };
      this.demo.supportGrants.unshift(grant);
      return { data: grant };
    }
    const grant = await prisma.supportAccessGrant.create({
      data: {
        organizationId: body.organizationId,
        superAdminUserId: user.sub,
        reason: body.reason,
        status: SupportGrantStatus.PENDING,
        expiresAt,
      },
    });
    await prisma.auditLog.create({
      data: {
        organizationId: body.organizationId,
        actorUserId: user.sub,
        supportGrantId: grant.id,
        action: 'SUPPORT_GRANT_REQUESTED',
        entityType: 'SupportAccessGrant',
        entityId: grant.id,
        afterJson: { reason: body.reason, expiresAt },
      },
    });
    return { data: grant };
  }

  @Get('audit-logs')
  async listAuditLogs() {
    if (isLocalDemoMode()) {
      return { data: this.demo.auditLogs };
    }
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { data: logs };
  }
}

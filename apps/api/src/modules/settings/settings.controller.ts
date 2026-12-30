import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { promises as dns } from 'dns';
import { prisma, SupportGrantStatus, withTenantContext } from '@propertyos/db';
import { PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller()
@UseGuards(AuthGuard, PolicyGuard)
export class SettingsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('settings/organization')
  @RequirePermissions(PERMISSIONS.ORG_SETTINGS_WRITE)
  async getOrganization(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return { data: this.demo.organizations.find((o) => o.id === user.orgId) };
    }
    const org = await prisma.organization.findUnique({
      where: { id: user.orgId! },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        domainVerified: true,
        status: true,
        brandingJson: true,
      },
    });
    return { data: org };
  }

  @Patch('settings/organization')
  @RequirePermissions(PERMISSIONS.ORG_SETTINGS_WRITE)
  async updateOrganization(
    @CurrentUser() user: AccessTokenPayload,
    @Body() body: { name?: string; customDomain?: string | null; brandingJson?: object },
  ) {
    if (isLocalDemoMode()) {
      const org = this.demo.organizations.find((o) => o.id === user.orgId);
      if (!org) throw new NotFoundException('Organization not found');
      if (body.name) org.name = body.name;
      if (body.customDomain !== undefined) {
        org.customDomain = body.customDomain;
        org.domainVerified = false;
      }
      if (body.brandingJson) org.brandingJson = { ...org.brandingJson, ...body.brandingJson };
      return { data: org };
    }
    const updated = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.update({
        where: { id: user.orgId! },
        data: {
          ...(body.name ? { name: body.name } : {}),
          ...(body.customDomain !== undefined
            ? { customDomain: body.customDomain, domainVerified: false }
            : {}),
          ...(body.brandingJson ? { brandingJson: body.brandingJson } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'ORGANIZATION_SETTINGS_UPDATED',
          entityType: 'Organization',
          entityId: user.orgId!,
          afterJson: body as object,
        },
      });
      return org;
    });
    return { data: updated };
  }

  @Post('settings/domain/verify')
  @RequirePermissions(PERMISSIONS.ORG_SETTINGS_WRITE)
  async verifyCustomDomain(@CurrentUser() user: AccessTokenPayload) {
    const org = await prisma.organization.findUnique({ where: { id: user.orgId! } });
    if (!org?.customDomain) {
      throw new BadRequestException('No custom domain configured for this organization');
    }

    let verified = false;
    if (org.customDomain.endsWith('.local') || org.customDomain.endsWith('.localhost')) {
      verified = true;
    } else {
      try {
        const records = await dns.resolveTxt(`_propertyos-verify.${org.customDomain}`);
        verified = records.flat().some((r) => r.includes(org.id) || r.includes('propertyos-verify'));
      } catch {
        verified = false;
      }
    }

    if (!verified) {
      throw new BadRequestException(
        `TXT record _propertyos-verify.${org.customDomain} not found. Add TXT value: propertyos-verify=${org.id}`,
      );
    }

    const updated = await prisma.organization.update({
      where: { id: org.id },
      data: { domainVerified: true },
    });

    await prisma.auditLog.create({
      data: {
        organizationId: org.id,
        actorUserId: user.sub,
        action: 'CUSTOM_DOMAIN_VERIFIED',
        entityType: 'Organization',
        entityId: org.id,
        afterJson: { customDomain: org.customDomain },
      },
    });

    return { data: updated };
  }

  @Get('settings/members')
  @RequirePermissions(PERMISSIONS.ORG_SETTINGS_WRITE)
  async listMembers(@CurrentUser() user: AccessTokenPayload) {
    const members = await withTenantContext(user.orgId!, (tx) =>
      tx.membership.findMany({
        where: { organizationId: user.orgId! },
        include: {
          user: { select: { id: true, email: true, fullName: true, mfaEnabled: true } },
          role: { select: { id: true, code: true, name: true } },
        },
      }),
    );
    return { data: members };
  }

  @Get('support-grants')
  @RequirePermissions(PERMISSIONS.SUPPORT_GRANT_MANAGE)
  async listSupportGrants(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return { data: this.demo.supportGrants.filter((g) => g.organizationId === user.orgId) };
    }
    const grants = await withTenantContext(user.orgId!, (tx) =>
      tx.supportAccessGrant.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { createdAt: 'desc' },
      }),
    );
    return { data: grants };
  }

  @Post('support-grants/:id/approve')
  @RequirePermissions(PERMISSIONS.SUPPORT_GRANT_MANAGE)
  async approveGrant(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const grant = this.demo.supportGrants.find((g) => g.id === id && g.organizationId === user.orgId);
      if (!grant) throw new NotFoundException('Support grant not found');
      grant.status = 'ACTIVE';
      return { data: grant };
    }
    const grant = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.supportAccessGrant.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!existing) throw new NotFoundException('Support grant not found');
      const updated = await tx.supportAccessGrant.update({
        where: { id },
        data: {
          status: SupportGrantStatus.ACTIVE,
          approvedByUserId: user.sub,
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          supportGrantId: id,
          action: 'SUPPORT_GRANT_APPROVED',
          entityType: 'SupportAccessGrant',
          entityId: id,
        },
      });
      return updated;
    });
    return { data: grant };
  }

  @Post('support-grants/:id/revoke')
  @RequirePermissions(PERMISSIONS.SUPPORT_GRANT_MANAGE)
  async revokeGrant(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    if (isLocalDemoMode()) {
      const grant = this.demo.supportGrants.find((g) => g.id === id && g.organizationId === user.orgId);
      if (!grant) throw new NotFoundException('Support grant not found');
      grant.status = 'REVOKED';
      return { data: grant };
    }
    const grant = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.supportAccessGrant.findFirst({
        where: { id, organizationId: user.orgId! },
      });
      if (!existing) throw new NotFoundException('Support grant not found');
      const updated = await tx.supportAccessGrant.update({
        where: { id },
        data: {
          status: SupportGrantStatus.REVOKED,
          revokedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          supportGrantId: id,
          action: 'SUPPORT_GRANT_REVOKED',
          entityType: 'SupportAccessGrant',
          entityId: id,
        },
      });
      return updated;
    });
    return { data: grant };
  }
}

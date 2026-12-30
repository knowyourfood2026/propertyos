import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  BillingCycle,
  MembershipStatus,
  OrganizationStatus,
  PlanCode,
  prisma,
  RoleCode as PrismaRoleCode,
} from '@propertyos/db';
import {
  AuthUserSummary,
  LoginInput,
  MembershipSummary,
  RegisterOrgInput,
  RoleCode,
} from '@propertyos/types';
import { hashPassword, verifyPassword } from '../../common/crypto/crypto.util';
import { AccessTokenPayload, signAccessToken } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Injectable()
export class AuthService {
  constructor(private readonly demo: DemoStoreService) {}

  async registerOrganization(input: RegisterOrgInput) {
    if (isLocalDemoMode()) {
      const email = input.email.toLowerCase();
      if (this.demo.users.some((u) => u.email === email)) {
        throw new ConflictException('An account with this email already exists');
      }
      if (this.demo.organizations.some((o) => o.slug === input.slug)) {
        throw new ConflictException('This workspace subdomain is already taken');
      }
      const userId = `u-${Date.now()}`;
      const orgId = `org-${Date.now()}`;
      const memId = `m-${Date.now()}`;
      const plan = this.demo.plans.find((p) => p.code === input.planCode) ?? this.demo.plans[0];
      const adminPerms = this.demo.memberships[0].permissions;

      this.demo.users.push({
        id: userId,
        email,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        isSuperAdmin: false,
        mfaEnabled: false,
      });
      this.demo.organizations.push({
        id: orgId,
        name: input.companyName,
        slug: input.slug,
        customDomain: null,
        domainVerified: false,
        status: 'TRIAL',
        brandingJson: { primaryColor: '#0F3D2E', accentColor: '#C2593F', displayName: input.companyName, hidePoweredBy: false },
        subscriptions: [{ plan: { name: plan.name, monthlyPriceCents: plan.monthlyPriceCents, annualPriceCents: plan.annualPriceCents }, status: 'TRIALING', billingCycle: input.billingCycle }],
      });
      this.demo.memberships.push({
        id: memId,
        userId,
        organizationId: orgId,
        roleId: 'r-admin',
        roleCode: RoleCode.COMPANY_ADMIN,
        roleName: 'Company Admin',
        permissions: adminPerms,
        allProperties: true,
        status: 'ACTIVE',
      });

      const token = signAccessToken({
        sub: userId,
        email,
        isSuperAdmin: false,
        orgId,
        membershipId: memId,
        roleCode: RoleCode.COMPANY_ADMIN,
        permissions: adminPerms,
      });
      return {
        accessToken: token,
        user: await this.getUserSummary(userId, orgId, RoleCode.COMPANY_ADMIN),
      };
    }
    const existingUser = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const existingSlug = await prisma.organization.findUnique({ where: { slug: input.slug } });
    if (existingSlug) {
      throw new ConflictException('This workspace subdomain is already taken');
    }

    const plan = await prisma.plan.findUnique({
      where: { code: input.planCode as unknown as PlanCode },
    });
    if (!plan) {
      throw new NotFoundException('Selected subscription plan not found');
    }

    const adminRole = await prisma.role.findFirst({
      where: { organizationId: null, code: PrismaRoleCode.COMPANY_ADMIN },
    });
    if (!adminRole) {
      throw new NotFoundException('System role COMPANY_ADMIN not seeded');
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email.toLowerCase(),
          passwordHash: hashPassword(input.password),
          fullName: input.fullName,
          isSuperAdmin: false,
        },
      });

      const org = await tx.organization.create({
        data: {
          name: input.companyName,
          slug: input.slug,
          status: OrganizationStatus.TRIAL,
          brandingJson: {
            primaryColor: '#0F3D2E',
            accentColor: '#C2593F',
            displayName: input.companyName,
            hidePoweredBy: false,
          },
        },
      });

      const now = new Date();
      const trialEnd = new Date(now);
      trialEnd.setDate(trialEnd.getDate() + 14);

      await tx.subscription.create({
        data: {
          organizationId: org.id,
          planId: plan.id,
          status: 'TRIALING',
          billingCycle: input.billingCycle as BillingCycle,
          currentPeriodStart: now,
          currentPeriodEnd: trialEnd,
        },
      });

      const membership = await tx.membership.create({
        data: {
          userId: user.id,
          organizationId: org.id,
          roleId: adminRole.id,
          status: MembershipStatus.ACTIVE,
          allProperties: true,
          joinedAt: now,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId: org.id,
          actorUserId: user.id,
          action: 'ORGANIZATION_REGISTERED',
          entityType: 'Organization',
          entityId: org.id,
          afterJson: { slug: org.slug, plan: plan.code },
        },
      });

      return { user, org, membership };
    });

    const permissions = (adminRole.permissionsJson as string[]) || [];
    const token = signAccessToken({
      sub: result.user.id,
      email: result.user.email,
      isSuperAdmin: false,
      orgId: result.org.id,
      membershipId: result.membership.id,
      roleCode: RoleCode.COMPANY_ADMIN,
      permissions,
    });

    return {
      accessToken: token,
      user: await this.getUserSummary(result.user.id, result.org.id, RoleCode.COMPANY_ADMIN),
    };
  }

  async registerMember(input: {
    fullName: string;
    email: string;
    password: string;
    roleCode: 'OWNER' | 'TENANT' | 'VENDOR';
    companySlug?: string;
  }) {
    if (isLocalDemoMode()) {
      const email = input.email.toLowerCase();
      if (this.demo.users.some((u) => u.email === email)) {
        throw new ConflictException('An account with this email already exists');
      }
      const org =
        this.demo.organizations.find((o) => o.slug === (input.companySlug || 'abc-homes')) ??
        this.demo.organizations[0];
      const userId = `u-${Date.now()}`;
      const memId = `m-${Date.now()}`;
      const roleEnum = input.roleCode as unknown as RoleCode;
      const templateMem = this.demo.memberships.find((m) => m.roleCode === roleEnum);
      const perms = templateMem?.permissions ?? [];

      this.demo.users.push({
        id: userId,
        email,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        isSuperAdmin: false,
        mfaEnabled: false,
      });
      this.demo.memberships.push({
        id: memId,
        userId,
        organizationId: org.id,
        roleId: `r-${input.roleCode.toLowerCase()}`,
        roleCode: roleEnum,
        roleName: input.roleCode,
        permissions: perms,
        allProperties: false,
        status: 'ACTIVE',
      });

      if (input.roleCode === 'OWNER') {
        this.demo.owners.unshift({
          id: `own-${Date.now()}`,
          organizationId: org.id,
          membershipId: memId,
          entityType: 'INDIVIDUAL',
          legalName: input.fullName,
          email,
          phone: '',
          payoutMethodStatus: 'PENDING',
        });
      } else if (input.roleCode === 'TENANT') {
        this.demo.tenants.unshift({
          id: `ten-${Date.now()}`,
          organizationId: org.id,
          membershipId: memId,
          fullName: input.fullName,
          email,
          phone: '',
          identityVerified: false,
        });
      } else if (input.roleCode === 'VENDOR') {
        this.demo.vendors.unshift({
          id: `ven-${Date.now()}`,
          organizationId: org.id,
          companyName: input.fullName,
          contactName: input.fullName,
          email,
          phone: '',
          w9OnFile: false,
          status: 'ACTIVE',
          deletedAt: null,
        });
      }

      this.demo.logAudit(org.id, `MEMBER_REGISTERED_${input.roleCode}`, 'User');

      const token = signAccessToken({
        sub: userId,
        email,
        isSuperAdmin: false,
        orgId: org.id,
        membershipId: memId,
        roleCode: roleEnum,
        permissions: perms,
      });
      return {
        accessToken: token,
        user: await this.getUserSummary(userId, org.id, roleEnum),
      };
    }
    throw new ConflictException('Self-registration requires local demo mode or invite token');
  }

  async login(input: LoginInput) {
    if (isLocalDemoMode()) {
      const user = this.demo.users.find((u) => u.email === input.email.toLowerCase());
      if (!user || !verifyPassword(input.password, user.passwordHash)) {
        throw new UnauthorizedException('Invalid email or password');
      }
      const userMems = this.demo.memberships.filter((m) => m.userId === user.id);
      const first = userMems[0] ?? null;
      const token = signAccessToken({
        sub: user.id,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
        orgId: first?.organizationId ?? null,
        membershipId: first?.id ?? null,
        roleCode: first?.roleCode ?? null,
        permissions: first?.permissions ?? [],
      });
      return {
        accessToken: token,
        user: await this.getUserSummary(user.id, first?.organizationId ?? null, first?.roleCode ?? null),
      };
    }

    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { organization: true, role: true },
        },
      },
    });

    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const firstMembership = user.memberships[0] ?? null;
    const permissions = firstMembership
      ? ((firstMembership.role.permissionsJson as string[]) ?? [])
      : [];

    const token = signAccessToken({
      sub: user.id,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      orgId: firstMembership?.organizationId ?? null,
      membershipId: firstMembership?.id ?? null,
      roleCode: (firstMembership?.role.code as unknown as RoleCode) ?? null,
      permissions,
    });

    return {
      accessToken: token,
      user: await this.getUserSummary(
        user.id,
        firstMembership?.organizationId ?? null,
        (firstMembership?.role.code as unknown as RoleCode) ?? null,
      ),
    };
  }

  async switchContext(
    currentUser: AccessTokenPayload,
    organizationId: string,
    membershipId?: string,
  ) {
    if (isLocalDemoMode()) {
      const mems = this.demo.memberships.filter(
        (m) => m.userId === currentUser.sub && m.organizationId === organizationId,
      );
      const target = membershipId ? mems.find((m) => m.id === membershipId) : mems[0];
      if (!target) throw new ForbiddenException('No active membership in this organization');
      const token = signAccessToken({
        sub: currentUser.sub,
        email: currentUser.email,
        isSuperAdmin: currentUser.isSuperAdmin,
        orgId: target.organizationId,
        membershipId: target.id,
        roleCode: target.roleCode,
        permissions: target.permissions,
      });
      return {
        accessToken: token,
        user: await this.getUserSummary(currentUser.sub, target.organizationId, target.roleCode),
      };
    }

    const memberships = await prisma.membership.findMany({
      where: {
        userId: currentUser.sub,
        organizationId,
        status: MembershipStatus.ACTIVE,
      },
      include: { organization: true, role: true },
    });

    const target = membershipId
      ? memberships.find((m) => m.id === membershipId)
      : memberships[0];

    if (!target) {
      throw new ForbiddenException('You do not have active membership in this organization');
    }

    const permissions = (target.role.permissionsJson as string[]) ?? [];
    const roleCode = target.role.code as unknown as RoleCode;
    const token = signAccessToken({
      sub: currentUser.sub,
      email: currentUser.email,
      isSuperAdmin: currentUser.isSuperAdmin,
      orgId: target.organizationId,
      membershipId: target.id,
      roleCode,
      permissions,
    });

    return {
      accessToken: token,
      user: await this.getUserSummary(currentUser.sub, target.organizationId, roleCode),
    };
  }

  async getUserSummary(
    userId: string,
    activeOrgId: string | null,
    activeRoleCode: RoleCode | null,
  ): Promise<AuthUserSummary> {
    if (isLocalDemoMode()) {
      const user = this.demo.users.find((u) => u.id === userId);
      if (!user) throw new NotFoundException('User not found');
      const memberships: MembershipSummary[] = this.demo.memberships
        .filter((m) => m.userId === userId)
        .map((m) => {
          const org = this.demo.organizations.find((o) => o.id === m.organizationId)!;
          return {
            membershipId: m.id,
            organizationId: m.organizationId,
            organizationName: org.name,
            organizationSlug: org.slug,
            roleCode: m.roleCode,
            roleName: m.roleName,
            permissions: m.permissions,
            allProperties: m.allProperties,
          };
        });
      return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isSuperAdmin: user.isSuperAdmin,
        mfaEnabled: user.mfaEnabled,
        activeOrganizationId: activeOrgId,
        activeRoleCode,
        memberships,
      };
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { organization: true, role: true },
        },
      },
    });

    const memberships: MembershipSummary[] = user.memberships.map((m) => ({
      membershipId: m.id,
      organizationId: m.organizationId,
      organizationName: m.organization.name,
      organizationSlug: m.organization.slug,
      roleCode: m.role.code as unknown as RoleCode,
      roleName: m.role.name,
      permissions: (m.role.permissionsJson as string[]) ?? [],
      allProperties: m.allProperties,
    }));

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isSuperAdmin: user.isSuperAdmin,
      mfaEnabled: user.mfaEnabled,
      activeOrganizationId: activeOrgId,
      activeRoleCode,
      memberships,
    };
  }
}

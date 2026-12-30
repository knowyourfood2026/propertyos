import {
  AccountType,
  BillingCycle,
  InspectionType,
  JournalSourceType,
  JournalStatus,
  LeaseStatus,
  MaintenancePriority,
  MaintenanceStatus,
  MembershipStatus,
  OrganizationStatus,
  PlanCode,
  PrismaClient,
  PropertyType,
  RoleCode as PrismaRoleCode,
  UnitStatus,
  WorkOrderStatus,
} from '@prisma/client';
import { randomBytes, scryptSync } from 'crypto';
import { PERMISSIONS } from '@propertyos/types';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  console.log('Seeding PropertyOS database...');

  // 1. Seed SaaS Plans
  const plans = [
    {
      code: PlanCode.STARTER,
      name: 'Starter',
      monthlyPriceCents: 14900,
      annualPriceCents: 149000,
      maxProperties: 50,
      maxTeamMembers: 3,
      featuresJson: { vendorPortal: false, customDomain: false, apiAccess: 'NONE', removeBadge: false, accounting: 'BASIC' },
    },
    {
      code: PlanCode.GROWTH,
      name: 'Growth',
      monthlyPriceCents: 34900,
      annualPriceCents: 349000,
      maxProperties: 250,
      maxTeamMembers: 15,
      featuresJson: { vendorPortal: true, customDomain: true, apiAccess: 'LIMITED', removeBadge: false, accounting: 'ADVANCED' },
    },
    {
      code: PlanCode.ENTERPRISE,
      name: 'Enterprise',
      monthlyPriceCents: 89900,
      annualPriceCents: 899000,
      maxProperties: null,
      maxTeamMembers: null,
      featuresJson: { vendorPortal: true, customDomain: true, apiAccess: 'FULL', removeBadge: true, accounting: 'ADVANCED' },
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({ where: { code: plan.code }, update: plan, create: plan });
  }

  // 2. Seed System Roles
  const roleDefinitions: Array<{ code: PrismaRoleCode; name: string; permissions: string[] }> = [
    { code: PrismaRoleCode.COMPANY_ADMIN, name: 'Company Admin', permissions: Object.values(PERMISSIONS) },
    {
      code: PrismaRoleCode.PROPERTY_MANAGER,
      name: 'Property Manager',
      permissions: [
        PERMISSIONS.PROPERTY_READ, PERMISSIONS.PROPERTY_WRITE, PERMISSIONS.OWNER_READ,
        PERMISSIONS.TENANT_READ, PERMISSIONS.TENANT_WRITE, PERMISSIONS.APPLICATION_DECIDE,
        PERMISSIONS.LEASE_READ, PERMISSIONS.LEASE_WRITE, PERMISSIONS.LEASE_SEND_SIGN,
        PERMISSIONS.PAYMENT_READ, PERMISSIONS.MAINTENANCE_ASSIGN, PERMISSIONS.INSPECTION_WRITE, PERMISSIONS.REPORT_READ,
      ],
    },
    {
      code: PrismaRoleCode.ACCOUNTANT,
      name: 'Accountant',
      permissions: [
        PERMISSIONS.PROPERTY_READ, PERMISSIONS.OWNER_READ, PERMISSIONS.PAYMENT_READ, PERMISSIONS.PAYMENT_REFUND,
        PERMISSIONS.LEDGER_POST, PERMISSIONS.LEDGER_REVERSE, PERMISSIONS.PAYOUT_APPROVE, PERMISSIONS.REPORT_READ, PERMISSIONS.DEPOSIT_DISPOSE,
      ],
    },
    {
      code: PrismaRoleCode.LEASING_AGENT,
      name: 'Leasing Agent',
      permissions: [PERMISSIONS.PROPERTY_READ, PERMISSIONS.TENANT_READ, PERMISSIONS.LEASE_READ, PERMISSIONS.LEASE_WRITE, PERMISSIONS.APPLICATION_DECIDE],
    },
    {
      code: PrismaRoleCode.OWNER,
      name: 'Property Owner',
      permissions: [PERMISSIONS.PROPERTY_READ, PERMISSIONS.PAYMENT_READ, PERMISSIONS.REPORT_READ, PERMISSIONS.ESTIMATE_APPROVE],
    },
    {
      code: PrismaRoleCode.TENANT,
      name: 'Tenant',
      permissions: [PERMISSIONS.LEASE_READ, PERMISSIONS.PAYMENT_INITIATE, PERMISSIONS.PAYMENT_READ],
    },
    {
      code: PrismaRoleCode.VENDOR,
      name: 'Vendor',
      permissions: [PERMISSIONS.MAINTENANCE_ASSIGN],
    },
  ];

  const roleMap = new Map<PrismaRoleCode, string>();
  for (const r of roleDefinitions) {
    const existing = await prisma.role.findFirst({ where: { organizationId: null, code: r.code } });
    if (existing) {
      await prisma.role.update({ where: { id: existing.id }, data: { name: r.name, permissionsJson: r.permissions } });
      roleMap.set(r.code, existing.id);
    } else {
      const created = await prisma.role.create({ data: { organizationId: null, code: r.code, name: r.name, permissionsJson: r.permissions } });
      roleMap.set(r.code, created.id);
    }
  }

  // 3. Seed Super Admin
  await prisma.user.upsert({
    where: { email: 'superadmin@propertyos.local' },
    update: {},
    create: {
      email: 'superadmin@propertyos.local',
      passwordHash: hashPassword('SuperAdmin123!'),
      fullName: 'PropertyOS Platform Admin',
      isSuperAdmin: true,
      emailVerifiedAt: new Date(),
    },
  });

  // 4. Seed Demo Organization (abc-homes)
  const growthPlan = await prisma.plan.findUniqueOrThrow({ where: { code: PlanCode.GROWTH } });
  const org = await prisma.organization.upsert({
    where: { slug: 'abc-homes' },
    update: {},
    create: {
      name: 'ABC Property Management',
      slug: 'abc-homes',
      status: OrganizationStatus.ACTIVE,
      brandingJson: { primaryColor: '#0F3D2E', accentColor: '#C2593F', displayName: 'ABC Homes & Management', hidePoweredBy: false },
    },
  });

  const existingSub = await prisma.subscription.findFirst({ where: { organizationId: org.id } });
  if (!existingSub) {
    const now = new Date();
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    await prisma.subscription.create({
      data: { organizationId: org.id, planId: growthPlan.id, status: 'ACTIVE', billingCycle: BillingCycle.MONTHLY, currentPeriodStart: now, currentPeriodEnd: nextMonth },
    });
  }

  // 5. Seed Demo Users & Memberships (Admin, Owner, Tenant, Vendor)
  const demoUsers = [
    { email: 'admin@abchomes.local', pass: 'DemoAdmin123!', name: 'Alex Morgan', role: PrismaRoleCode.COMPANY_ADMIN, allProps: true },
    { email: 'owner@abchomes.local', pass: 'DemoOwner123!', name: 'Elena Vance (Owner)', role: PrismaRoleCode.OWNER, allProps: false },
    { email: 'tenant@abchomes.local', pass: 'DemoTenant123!', name: 'Marcus Chen (Tenant)', role: PrismaRoleCode.TENANT, allProps: false },
    { email: 'vendor@abchomes.local', pass: 'DemoVendor123!', name: 'Apex Plumbing & HVAC', role: PrismaRoleCode.VENDOR, allProps: false },
  ];

  const membershipByEmail = new Map<string, string>();
  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { email: u.email, passwordHash: hashPassword(u.pass), fullName: u.name, emailVerifiedAt: new Date() },
    });
    const roleId = roleMap.get(u.role)!;
    const mem = await prisma.membership.upsert({
      where: { userId_organizationId_roleId: { userId: user.id, organizationId: org.id, roleId } },
      update: {},
      create: { userId: user.id, organizationId: org.id, roleId, status: MembershipStatus.ACTIVE, allProperties: u.allProps, joinedAt: new Date() },
    });
    membershipByEmail.set(u.email, mem.id);
  }

  // 6. Seed Sample Properties, Units, Owner, Tenant, COA & Journal Entry if none exist
  const propCount = await prisma.property.count({ where: { organizationId: org.id } });
  if (propCount === 0) {
    const p1 = await prisma.property.create({
      data: {
        organizationId: org.id,
        code: 'OAK-01',
        name: 'The Oakridge Residences',
        propertyType: PropertyType.MULTI_FAMILY,
        addressLine1: '4120 Oakridge Blvd',
        city: 'Kansas City',
        state: 'MO',
        zipCode: '64111',
        description: 'Boutique mid-rise residences with modern finishes and private balconies.',
        imagesJson: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'],
      },
    });
    await prisma.unit.create({
      data: {
        organizationId: org.id,
        propertyId: p1.id,
        unitNumber: 'Suite 4B',
        bedrooms: 2,
        bathrooms: 2,
        sqft: 1280,
        marketRentCents: 225000,
        securityDepositCents: 225000,
        status: UnitStatus.VACANT_READY,
        isListed: true,
      },
    });

    const owner = await prisma.owner.create({
      data: {
        organizationId: org.id,
        membershipId: membershipByEmail.get('owner@abchomes.local'),
        entityType: 'LLC',
        legalName: 'Vance Capital Holdings LLC',
        email: 'owner@abchomes.local',
        payoutMethodStatus: 'VERIFIED',
      },
    });

    await prisma.propertyOwner.create({
      data: { organizationId: org.id, propertyId: p1.id, ownerId: owner.id, ownershipPct: 100, managementFeePct: 8.5, placementFeePct: 50 },
    });

    await prisma.tenant.create({
      data: {
        organizationId: org.id,
        membershipId: membershipByEmail.get('tenant@abchomes.local'),
        fullName: 'Marcus Chen',
        email: 'tenant@abchomes.local',
        identityVerified: true,
      },
    });

    await prisma.vendor.create({
      data: {
        organizationId: org.id,
        companyName: 'Apex Plumbing & HVAC',
        contactName: 'Sam Rivera',
        email: 'vendor@abchomes.local',
        phone: '(816) 555-0177',
        w9OnFile: true,
        status: 'ACTIVE',
      },
    });

    const coa = [
      { code: '1000', name: 'Operating Cash', type: AccountType.ASSET, isTrustAccount: false },
      { code: '1010', name: 'Trust / Escrow Cash', type: AccountType.ASSET, isTrustAccount: true },
      { code: '2100', name: 'Security Deposit Liability', type: AccountType.LIABILITY, isTrustAccount: true },
      { code: '2300', name: 'Accounts Payable - Vendors', type: AccountType.LIABILITY, isTrustAccount: false },
      { code: '4000', name: 'Management Fee Income', type: AccountType.INCOME, isTrustAccount: false },
      { code: '4100', name: 'Rental Income (Owner Pass-Through)', type: AccountType.INCOME, isTrustAccount: false },
      { code: '5100', name: 'Maintenance & Repairs Expense', type: AccountType.EXPENSE, isTrustAccount: false },
    ];
    for (const acc of coa) {
      await prisma.account.upsert({
        where: { organizationId_code: { organizationId: org.id, code: acc.code } },
        update: {},
        create: { organizationId: org.id, ...acc, isSystem: true },
      });
    }

    await prisma.inspection.create({
      data: { organizationId: org.id, propertyId: p1.id, unitId: (await prisma.unit.findFirstOrThrow({ where: { propertyId: p1.id } })).id, type: InspectionType.ANNUAL, scheduledAt: new Date(Date.now() + 7 * 86400000) },
    });
  }

  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

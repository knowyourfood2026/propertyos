import { Global, Injectable, Module } from '@nestjs/common';
import { RoleCode, PERMISSIONS } from '@propertyos/types';
import { hashPassword } from '../crypto/crypto.util';

export function isLocalDemoMode(): boolean {
  return process.env.LOCAL_DEMO_MODE === 'true';
}

export interface DemoUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
}

export interface DemoMembership {
  id: string;
  userId: string;
  organizationId: string;
  roleId: string;
  roleCode: RoleCode;
  roleName: string;
  permissions: string[];
  allProperties: boolean;
  status: 'ACTIVE';
}

@Injectable()
export class DemoStoreService {
  readonly orgId = '11111111-1111-4111-8111-111111111111';

  plans = [
    {
      id: 'plan-starter',
      code: 'STARTER',
      name: 'Starter',
      monthlyPriceCents: 14900,
      annualPriceCents: 149000,
      maxProperties: 50,
      maxTeamMembers: 3,
      featuresJson: { vendorPortal: false, customDomain: false },
    },
    {
      id: 'plan-growth',
      code: 'GROWTH',
      name: 'Growth',
      monthlyPriceCents: 34900,
      annualPriceCents: 349000,
      maxProperties: 250,
      maxTeamMembers: 15,
      featuresJson: { vendorPortal: true, customDomain: true },
    },
    {
      id: 'plan-enterprise',
      code: 'ENTERPRISE',
      name: 'Enterprise',
      monthlyPriceCents: 89900,
      annualPriceCents: 899000,
      maxProperties: null,
      maxTeamMembers: null,
      featuresJson: { vendorPortal: true, customDomain: true, removeBadge: true },
    },
  ];

  organizations = [
    {
      id: this.orgId,
      name: 'ABC Property Management',
      slug: 'abc-homes',
      customDomain: null as string | null,
      domainVerified: false,
      status: 'ACTIVE',
      brandingJson: {
        primaryColor: '#0F3D2E',
        accentColor: '#C2593F',
        displayName: 'ABC Homes & Management',
        hidePoweredBy: false,
      },
      subscriptions: [{ plan: { name: 'Growth', monthlyPriceCents: 34900, annualPriceCents: 349000 }, status: 'ACTIVE', billingCycle: 'MONTHLY' }],
    },
  ];

  users: DemoUser[] = [
    {
      id: 'u-super',
      email: 'superadmin@propertyos.local',
      passwordHash: hashPassword('SuperAdmin123!'),
      fullName: 'PropertyOS Super Admin',
      isSuperAdmin: true,
      mfaEnabled: false,
    },
    {
      id: 'u-admin',
      email: 'admin@abchomes.local',
      passwordHash: hashPassword('DemoAdmin123!'),
      fullName: 'Alex Morgan',
      isSuperAdmin: false,
      mfaEnabled: false,
    },
    {
      id: 'u-owner',
      email: 'owner@abchomes.local',
      passwordHash: hashPassword('DemoOwner123!'),
      fullName: 'Elena Vance (Owner)',
      isSuperAdmin: false,
      mfaEnabled: false,
    },
    {
      id: 'u-tenant',
      email: 'tenant@abchomes.local',
      passwordHash: hashPassword('DemoTenant123!'),
      fullName: 'Marcus Chen (Tenant)',
      isSuperAdmin: false,
      mfaEnabled: false,
    },
    {
      id: 'u-vendor',
      email: 'vendor@abchomes.local',
      passwordHash: hashPassword('DemoVendor123!'),
      fullName: 'Apex Plumbing & HVAC',
      isSuperAdmin: false,
      mfaEnabled: false,
    },
  ];

  memberships: DemoMembership[] = [
    {
      id: 'm-admin',
      userId: 'u-admin',
      organizationId: this.orgId,
      roleId: 'r-admin',
      roleCode: RoleCode.COMPANY_ADMIN,
      roleName: 'Company Admin',
      permissions: Object.values(PERMISSIONS),
      allProperties: true,
      status: 'ACTIVE',
    },
    {
      id: 'm-owner',
      userId: 'u-owner',
      organizationId: this.orgId,
      roleId: 'r-owner',
      roleCode: RoleCode.OWNER,
      roleName: 'Property Owner',
      permissions: [PERMISSIONS.PROPERTY_READ, PERMISSIONS.PAYMENT_READ, PERMISSIONS.REPORT_READ, PERMISSIONS.ESTIMATE_APPROVE],
      allProperties: false,
      status: 'ACTIVE',
    },
    {
      id: 'm-tenant',
      userId: 'u-tenant',
      organizationId: this.orgId,
      roleId: 'r-tenant',
      roleCode: RoleCode.TENANT,
      roleName: 'Tenant',
      permissions: [PERMISSIONS.LEASE_READ, PERMISSIONS.PAYMENT_INITIATE, PERMISSIONS.PAYMENT_READ],
      allProperties: false,
      status: 'ACTIVE',
    },
    {
      id: 'm-vendor',
      userId: 'u-vendor',
      organizationId: this.orgId,
      roleId: 'r-vendor',
      roleCode: RoleCode.VENDOR,
      roleName: 'Vendor',
      permissions: [PERMISSIONS.MAINTENANCE_ASSIGN],
      allProperties: false,
      status: 'ACTIVE',
    },
  ];

  properties = [
    {
      id: 'prop-1',
      organizationId: this.orgId,
      code: 'OAK-01',
      name: 'The Oakridge Residences',
      propertyType: 'MULTI_FAMILY',
      addressLine1: '4120 Oakridge Blvd',
      city: 'Kansas City',
      state: 'MO',
      zipCode: '64111',
      status: 'ACTIVE',
      deletedAt: null as Date | null,
      description: 'Boutique mid-rise residences with modern finishes, quartz countertops, and private balconies.',
      imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      id: 'prop-2',
      organizationId: this.orgId,
      code: 'MPL-02',
      name: 'Maple Creek Townhomes',
      propertyType: 'TOWNHOUSE',
      addressLine1: '890 Maple Creek Way',
      city: 'Overland Park',
      state: 'KS',
      zipCode: '66210',
      status: 'ACTIVE',
      deletedAt: null as Date | null,
      description: 'Spacious 3-bedroom townhomes with attached two-car garages and fenced backyards.',
      imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      id: 'prop-3',
      organizationId: this.orgId,
      code: 'CDR-03',
      name: 'Cedar Park Modern Home',
      propertyType: 'SINGLE_FAMILY',
      addressLine1: '1524 Cedar Park Ln',
      city: 'Leawood',
      state: 'KS',
      zipCode: '66206',
      status: 'ACTIVE',
      deletedAt: null as Date | null,
      description: 'Architectural single-family residence in top-rated school district with chef kitchen.',
      imageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      images: [
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600573472591-ee6b68d14c68?auto=format&fit=crop&w=1200&q=80',
      ],
    },
  ];

  units = [
    {
      id: 'unit-101',
      organizationId: this.orgId,
      propertyId: 'prop-1',
      unitNumber: 'Suite 4B',
      bedrooms: 2,
      bathrooms: 2,
      sqft: 1280,
      marketRentCents: 225000,
      securityDepositCents: 225000,
      status: 'VACANT_READY',
      isListed: true,
      deletedAt: null as Date | null,
    },
    {
      id: 'unit-201',
      organizationId: this.orgId,
      propertyId: 'prop-2',
      unitNumber: 'Townhome 12',
      bedrooms: 3,
      bathrooms: 2.5,
      sqft: 1850,
      marketRentCents: 279000,
      securityDepositCents: 279000,
      status: 'VACANT_READY',
      isListed: true,
      deletedAt: null as Date | null,
    },
    {
      id: 'unit-301',
      organizationId: this.orgId,
      propertyId: 'prop-3',
      unitNumber: 'Main Residence',
      bedrooms: 4,
      bathrooms: 3,
      sqft: 2450,
      marketRentCents: 345000,
      securityDepositCents: 345000,
      status: 'OCCUPIED',
      isListed: true,
      deletedAt: null as Date | null,
    },
  ];

  owners = [
    {
      id: 'own-1',
      organizationId: this.orgId,
      membershipId: 'm-owner' as string | null,
      entityType: 'LLC',
      legalName: 'Vance Capital Holdings LLC',
      email: 'owner@abchomes.local',
      phone: '(816) 555-0142',
      payoutMethodStatus: 'VERIFIED',
    },
  ];

  tenants = [
    {
      id: 'ten-1',
      organizationId: this.orgId,
      membershipId: 'm-tenant' as string | null,
      fullName: 'Marcus Chen',
      email: 'tenant@abchomes.local',
      phone: '(913) 555-0188',
      identityVerified: true,
    },
  ];

  crmLeads: Array<{
    id: string;
    organizationId: string;
    source: string;
    ownerName: string;
    email: string;
    phone: string;
    propertyAddress: string;
    estimatedRentMinCents: number | null;
    estimatedRentMaxCents: number | null;
    stage: string;
    createdAt: string;
  }> = [
    {
      id: 'lead-1',
      organizationId: this.orgId,
      source: 'RENT_ANALYSIS',
      ownerName: 'Jordan Blake',
      email: 'jordan.blake@example.com',
      phone: '(816) 555-0199',
      propertyAddress: '742 Brookside Rd, Kansas City, MO 64113',
      estimatedRentMinCents: 245000,
      estimatedRentMaxCents: 275000,
      stage: 'QUALIFIED',
      createdAt: new Date().toISOString(),
    },
  ];

  applications: Array<{
    id: string;
    organizationId: string;
    unitId: string;
    status: string;
    incomeMonthlyCents: number;
    moveInDate: string;
    fcraConsentSignedAt: string | null;
    decisionReasonCode: string | null;
    decisionNotes: string | null;
    screeningRecords: Array<{
      id: string;
      creditStatus: string | null;
      evictionStatus: string | null;
      backgroundStatus: string | null;
      adverseActionSentAt: string | null;
    }>;
  }> = [
    {
      id: 'app-1',
      organizationId: this.orgId,
      unitId: 'unit-101',
      status: 'UNDER_REVIEW',
      incomeMonthlyCents: 820000,
      moveInDate: '2027-02-01',
      fcraConsentSignedAt: new Date().toISOString(),
      decisionReasonCode: null,
      decisionNotes: 'Applicant: Taylor Brooks (taylor@example.com)',
      screeningRecords: [
        {
          id: 'scr-1',
          creditStatus: 'PASS_TIER_A',
          evictionStatus: 'CLEAR',
          backgroundStatus: 'CLEAR',
          adverseActionSentAt: null,
        },
      ],
    },
  ];

  leases = [
    {
      id: 'lease-1',
      organizationId: this.orgId,
      unitId: 'unit-301',
      status: 'ACTIVE',
      startDate: '2026-06-01T00:00:00.000Z',
      endDate: '2027-05-31T00:00:00.000Z',
      monthlyRentCents: 345000,
      securityDepositCents: 345000,
      unit: { unitNumber: 'Main Residence', property: { name: 'Cedar Park Modern Home' } },
      leaseTenants: [{ tenant: { fullName: 'Marcus Chen' } }],
    },
  ];

  accounts = [
    { id: 'acc-1000', organizationId: this.orgId, code: '1000', name: 'Operating Cash', type: 'ASSET', isTrustAccount: false },
    { id: 'acc-1010', organizationId: this.orgId, code: '1010', name: 'Trust / Escrow Cash', type: 'ASSET', isTrustAccount: true },
    { id: 'acc-2100', organizationId: this.orgId, code: '2100', name: 'Security Deposit Liability', type: 'LIABILITY', isTrustAccount: true },
    { id: 'acc-2300', organizationId: this.orgId, code: '2300', name: 'Accounts Payable - Vendors', type: 'LIABILITY', isTrustAccount: false },
    { id: 'acc-4000', organizationId: this.orgId, code: '4000', name: 'Management Fee Income', type: 'INCOME', isTrustAccount: false },
    { id: 'acc-4100', organizationId: this.orgId, code: '4100', name: 'Rental Income (Owner Pass-Through)', type: 'INCOME', isTrustAccount: false },
    { id: 'acc-5100', organizationId: this.orgId, code: '5100', name: 'Maintenance & Repairs Expense', type: 'EXPENSE', isTrustAccount: false },
  ];

  journalEntries: Array<{
    id: string;
    organizationId: string;
    entryNumber: string;
    entryDate: string;
    description: string;
    sourceType: string;
    status: string;
    reversesEntryId: string | null;
    lines: Array<{ id: string; debitCents: number; creditCents: number; account: { code: string; name: string } }>;
  }> = [
    {
      id: 'je-1',
      organizationId: this.orgId,
      entryNumber: 'JE-2026-001',
      entryDate: new Date().toISOString(),
      description: 'December Rent Settlement — Cedar Park Main Residence',
      sourceType: 'PAYMENT',
      status: 'POSTED',
      reversesEntryId: null,
      lines: [
        { id: 'l-1', debitCents: 345000, creditCents: 0, account: { code: '1010', name: 'Trust / Escrow Cash' } },
        { id: 'l-2', debitCents: 0, creditCents: 345000, account: { code: '4100', name: 'Rental Income (Owner Pass-Through)' } },
      ],
    },
    {
      id: 'je-2',
      organizationId: this.orgId,
      entryNumber: 'JE-2026-002',
      entryDate: new Date().toISOString(),
      description: 'HVAC Seasonal Tune-Up — Maple Creek Townhome 12',
      sourceType: 'VENDOR_BILL',
      status: 'POSTED',
      reversesEntryId: null,
      lines: [
        { id: 'l-3', debitCents: 18500, creditCents: 0, account: { code: '5100', name: 'Maintenance & Repairs Expense' } },
        { id: 'l-4', debitCents: 0, creditCents: 18500, account: { code: '2300', name: 'Accounts Payable - Vendors' } },
      ],
    },
  ];

  payments = [
    {
      id: 'pay-1',
      organizationId: this.orgId,
      leaseId: 'lease-1',
      amountCents: 345000,
      paymentMethodType: 'ACH',
      status: 'SUCCEEDED',
      stripePaymentIntentId: 'pi_demo_3450_settled',
      createdAt: new Date().toISOString(),
    },
  ];

  vendors = [
    {
      id: 'ven-1',
      organizationId: this.orgId,
      companyName: 'Apex Plumbing & HVAC',
      contactName: 'Sam Rivera',
      email: 'vendor@abchomes.local',
      phone: '(816) 555-0177',
      w9OnFile: true,
      status: 'ACTIVE' as 'ACTIVE' | 'PAUSED' | 'SUSPENDED',
      deletedAt: null as Date | null,
    },
  ];

  showings: Array<{
    id: string;
    unitId: string;
    attendeeName: string;
    attendeeEmail: string;
    preferredDate: string;
    status: string;
  }> = [];

  maintenanceRequests = [
    {
      id: 'mr-1',
      organizationId: this.orgId,
      propertyId: 'prop-3',
      unitId: 'unit-301',
      title: 'Kitchen sink slow drain',
      category: 'PLUMBING',
      priority: 'MEDIUM',
      status: 'ASSIGNED',
      workOrders: [
        {
          id: 'wo-1',
          status: 'ESTIMATE_SUBMITTED',
          estimateAmountCents: 28500,
          maintenanceRequest: { title: 'Kitchen sink slow drain', priority: 'MEDIUM', category: 'PLUMBING' },
        },
      ],
    },
  ];

  inspections = [
    {
      id: 'insp-1',
      organizationId: this.orgId,
      type: 'ANNUAL',
      status: 'SCHEDULED',
      scheduledAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    },
  ];

  supportGrants: Array<{
    id: string;
    organizationId: string;
    reason: string;
    status: string;
    expiresAt: string;
  }> = [];

  auditLogs: Array<{
    id: string;
    organizationId: string | null;
    action: string;
    entityType: string;
    createdAt: string;
  }> = [
    {
      id: 'aud-1',
      organizationId: this.orgId,
      action: 'ORGANIZATION_SEEDED',
      entityType: 'Organization',
      createdAt: new Date().toISOString(),
    },
  ];

  messages: Array<{
    id: string;
    organizationId: string;
    channel: 'EMAIL' | 'SMS' | 'PORTAL';
    recipient: string;
    subject: string;
    body: string;
    createdAt: string;
  }> = [
    {
      id: 'msg-1',
      organizationId: this.orgId,
      channel: 'EMAIL',
      recipient: 'tenant@abchomes.local',
      subject: 'January 2027 Rent Reminder — Cedar Park Main Residence',
      body: 'Hi Marcus, your monthly rent of $3,450.00 is due on Jan 1. You can pay via ACH in your Tenant Portal.',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'msg-2',
      organizationId: this.orgId,
      channel: 'PORTAL',
      recipient: 'owner@abchomes.local',
      subject: 'Maintenance Estimate Pending Approval ($285.00)',
      body: 'Apex Plumbing & HVAC submitted a $285.00 estimate for Kitchen sink slow drain. Please review in your Owner Portal.',
      createdAt: new Date().toISOString(),
    },
  ];

  logAudit(organizationId: string | null, action: string, entityType: string) {
    this.auditLogs.unshift({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      organizationId,
      action,
      entityType,
      createdAt: new Date().toISOString(),
    });
  }
}

@Global()
@Module({
  providers: [DemoStoreService],
  exports: [DemoStoreService],
})
export class DemoStoreModule {}

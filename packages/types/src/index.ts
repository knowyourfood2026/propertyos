import { z } from 'zod';

export enum PlanCode {
  STARTER = 'STARTER',
  GROWTH = 'GROWTH',
  ENTERPRISE = 'ENTERPRISE',
}

export enum OrganizationStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  PAST_DUE = 'PAST_DUE',
  SUSPENDED = 'SUSPENDED',
}

export enum RoleCode {
  COMPANY_ADMIN = 'COMPANY_ADMIN',
  PROPERTY_MANAGER = 'PROPERTY_MANAGER',
  ACCOUNTANT = 'ACCOUNTANT',
  LEASING_AGENT = 'LEASING_AGENT',
  OWNER = 'OWNER',
  TENANT = 'TENANT',
  VENDOR = 'VENDOR',
}

export const PERMISSIONS = {
  PROPERTY_READ: 'property:read',
  PROPERTY_WRITE: 'property:write',
  OWNER_READ: 'owner:read',
  OWNER_WRITE: 'owner:write',
  TENANT_READ: 'tenant:read',
  TENANT_WRITE: 'tenant:write',
  APPLICATION_DECIDE: 'application:decide',
  SCREENING_VIEW_RAW: 'screening:view_raw',
  LEASE_READ: 'lease:read',
  LEASE_WRITE: 'lease:write',
  LEASE_SEND_SIGN: 'lease:send_sign',
  PAYMENT_READ: 'payment:read',
  PAYMENT_INITIATE: 'payment:initiate',
  PAYMENT_REFUND: 'payment:refund',
  LEDGER_POST: 'ledger:post',
  LEDGER_REVERSE: 'ledger:reverse',
  PAYOUT_APPROVE: 'payout:approve',
  REPORT_READ: 'report:read',
  MAINTENANCE_ASSIGN: 'maintenance:assign',
  ESTIMATE_APPROVE: 'estimate:approve',
  VENDOR_MANAGE: 'vendor:manage',
  INSPECTION_WRITE: 'inspection:write',
  DEPOSIT_DISPOSE: 'deposit:dispose',
  ORG_SETTINGS_WRITE: 'org_settings:write',
  SUPPORT_GRANT_MANAGE: 'support_grant:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type TenantMode = 'SAAS_PUBLIC' | 'ORG_TENANT';

export interface OrganizationBranding {
  primaryColor: string;
  accentColor: string;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  displayName?: string | null;
  hidePoweredBy?: boolean;
}

export interface ApiPaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiPaginationMeta;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
}

export const RentAnalysisInputSchema = z.object({
  addressLine1: z.string().min(3),
  city: z.string().min(2),
  state: z.string().length(2),
  zipCode: z.string().min(5).max(10),
  propertyType: z.enum(['SINGLE_FAMILY', 'MULTI_FAMILY', 'CONDO', 'TOWNHOUSE']),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().min(0.5).max(20),
  sqft: z.number().int().min(100).max(50000),
  condition: z.enum(['TURNKEY', 'GOOD', 'NEEDS_WORK']),
  strategy: z.enum(['LONG_TERM_RENTAL', 'PORTFOLIO_GROWTH', 'ACCIDENTAL_LANDLORD']),
  maintenancePreference: z.enum(['FULL_SERVICE', 'OWNER_APPROVED_OVER_LIMIT', 'SELF_MANAGED']),
  ownerName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
});

export type RentAnalysisInput = z.infer<typeof RentAnalysisInputSchema>;

export const RegisterOrgSchema = z.object({
  companyName: z.string().min(2).max(120),
  slug: z
    .string()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  planCode: z.nativeEnum(PlanCode).default(PlanCode.STARTER),
  billingCycle: z.enum(['MONTHLY', 'ANNUAL']).default('MONTHLY'),
});

export type RegisterOrgInput = z.infer<typeof RegisterOrgSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  mfaCode: z.string().optional(),
});

export type LoginInput = z.infer<typeof LoginSchema>;

export const SwitchContextSchema = z.object({
  organizationId: z.string().uuid(),
  membershipId: z.string().uuid().optional(),
});

export const DemoRequestSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  companyName: z.string().min(2),
  portfolioSize: z.enum(['1-50', '51-250', '251-1000', '1000+']),
  currentSoftware: z.string().optional(),
  notes: z.string().optional(),
});

export interface MembershipSummary {
  membershipId: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  roleCode: RoleCode;
  roleName: string;
  permissions: string[];
  allProperties: boolean;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
  activeOrganizationId: string | null;
  activeRoleCode: RoleCode | null;
  memberships: MembershipSummary[];
}

export const CreatePropertySchema = z.object({
  code: z.string().min(2).max(24),
  name: z.string().min(2).max(120),
  propertyType: z.enum(['SINGLE_FAMILY', 'MULTI_FAMILY', 'CONDO', 'TOWNHOUSE', 'COMMERCIAL']),
  addressLine1: z.string().min(3),
  addressLine2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().length(2),
  zipCode: z.string().min(5).max(10),
});

export const CreateUnitSchema = z.object({
  unitNumber: z.string().min(1).max(32),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().min(0.5).max(20),
  sqft: z.number().int().min(100).max(50000),
  marketRentCents: z.number().int().min(0),
  securityDepositCents: z.number().int().min(0),
  isListed: z.boolean().default(false),
});

export const CreateOwnerSchema = z.object({
  entityType: z.enum(['INDIVIDUAL', 'LLC', 'TRUST']).default('INDIVIDUAL'),
  legalName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().optional(),
});

export const AssignPropertyOwnerSchema = z.object({
  ownerId: z.string().uuid(),
  ownershipPct: z.number().min(0.01).max(100),
  managementFeePct: z.number().min(0).max(50).default(8.5),
  placementFeePct: z.number().min(0).max(100).default(50),
  maintenanceApprovalLimitCents: z.number().int().min(0).default(50000),
});

export const CreateTenantSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().optional(),
});

export const UpdateLeadStageSchema = z.object({
  stage: z.enum(['NEW', 'QUALIFIED', 'PROPOSAL_SENT', 'SIGNED', 'LOST']),
});

export const BookShowingSchema = z.object({
  unitId: z.string().min(1),
  attendeeName: z.string().min(2),
  attendeeEmail: z.string().email(),
  preferredDate: z.string().min(4),
});

export const SubmitApplicationSchema = z.object({
  unitId: z.string().min(1),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  incomeMonthlyCents: z.number().int().min(0),
  moveInDate: z.string().min(4),
  fcraConsentSigned: z.boolean().refine((v) => v === true, {
    message: 'FCRA screening consent must be explicitly accepted',
  }),
});

export const DecideApplicationSchema = z.object({
  decision: z.enum(['APPROVED', 'DENIED']),
  decisionReasonCode: z.string().optional(),
  decisionNotes: z.string().optional(),
});

export const CreateLeaseSchema = z.object({
  unitId: z.string().min(1),
  tenantId: z.string().min(1),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  monthlyRentCents: z.number().int().min(0),
  securityDepositCents: z.number().int().min(0),
  autoRenew: z.boolean().default(false),
});

export const JournalLineInputSchema = z.object({
  accountId: z.string().uuid(),
  propertyId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
  leaseId: z.string().uuid().optional(),
  vendorId: z.string().uuid().optional(),
  debitCents: z.number().int().min(0),
  creditCents: z.number().int().min(0),
});

export const CreateJournalEntrySchema = z.object({
  entryDate: z.string().min(4),
  description: z.string().min(2).max(255),
  sourceType: z
    .enum(['RENT_CHARGE', 'PAYMENT', 'OWNER_PAYOUT', 'VENDOR_BILL', 'DEPOSIT_DISPOSITION', 'MANUAL'])
    .default('MANUAL'),
  lines: z.array(JournalLineInputSchema).min(2),
});

export const CreatePaymentIntentSchema = z.object({
  leaseId: z.string().min(1),
  payerTenantId: z.string().min(1),
  amountCents: z.number().int().positive(),
  paymentMethodType: z.enum(['ACH', 'CARD']).default('ACH'),
});

export const CreateMaintenanceRequestSchema = z.object({
  propertyId: z.string().min(1),
  unitId: z.string().min(1),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'HVAC', 'APPLIANCE', 'STRUCTURAL', 'OTHER']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY']).default('MEDIUM'),
  title: z.string().min(3).max(150),
  description: z.string().min(5),
  entryPermission: z.boolean().default(true),
});

export const CreateVendorSchema = z.object({
  companyName: z.string().min(2).max(120),
  contactName: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(7),
  serviceCategories: z.array(z.string()).default([]),
  serviceZips: z.array(z.string()).default([]),
  w9OnFile: z.boolean().default(false),
});

export const CreateWorkOrderSchema = z.object({
  vendorId: z.string().min(1).optional(),
  scheduledAt: z.string().optional(),
});

export const SubmitEstimateSchema = z.object({
  estimateAmountCents: z.number().int().positive(),
});

export const CreateInspectionSchema = z.object({
  propertyId: z.string().min(1),
  unitId: z.string().min(1),
  type: z.enum(['MOVE_IN', 'MOVE_OUT', 'ANNUAL', 'DRIVE_BY']),
  scheduledAt: z.string().min(4),
});






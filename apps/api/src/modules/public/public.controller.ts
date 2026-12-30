import { Body, Controller, Get, NotFoundException, Param, Post, Query, Req, UsePipes } from '@nestjs/common';
import { Request } from 'express';
import { ApplicationStatus, prisma, withTenantContext } from '@propertyos/db';
import {
  BookShowingSchema,
  DemoRequestSchema,
  RentAnalysisInput,
  RentAnalysisInputSchema,
  SubmitApplicationSchema,
} from '@propertyos/types';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('public')
export class PublicController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('plans')
  async getPlans() {
    if (isLocalDemoMode()) return { data: this.demo.plans };
    const plans = await prisma.plan.findMany({
      orderBy: { monthlyPriceCents: 'asc' },
    });
    return { data: plans };
  }

  @Get('tenant-config')
  async getTenantConfig(@Query('slug') slug?: string, @Query('domain') domain?: string) {
    if (!slug && !domain) {
      throw new NotFoundException('Provide slug or domain');
    }
    if (isLocalDemoMode()) {
      const org = this.demo.organizations.find((o) => (slug ? o.slug === slug : o.customDomain === domain));
      if (!org) throw new NotFoundException('Organization not found');
      return { data: org };
    }
    const org = await prisma.organization.findFirst({
      where: {
        deletedAt: null,
        ...(slug ? { slug } : { customDomain: domain, domainVerified: true }),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        customDomain: true,
        brandingJson: true,
        status: true,
      },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return { data: org };
  }

  @Get('listings')
  async listPublicListings(
    @Query('slug') slug?: string,
    @Query('city') city?: string,
    @Query('minBeds') minBeds?: string,
    @Query('maxRentCents') maxRentCents?: string,
  ) {
    if (isLocalDemoMode()) {
      const units = this.demo.units
        .filter((u) => u.isListed && !u.deletedAt)
        .filter((u) => !minBeds || u.bedrooms >= Number(minBeds))
        .filter((u) => !maxRentCents || u.marketRentCents <= Number(maxRentCents))
        .map((u) => ({
          ...u,
          property: this.demo.properties.find((p) => p.id === u.propertyId)!,
        }))
        .filter((u) => !city || u.property.city.toLowerCase().includes(city.toLowerCase()));
      return { data: units };
    }

    const org = slug
      ? await prisma.organization.findFirst({ where: { slug, deletedAt: null } })
      : await prisma.organization.findFirst({ where: { deletedAt: null } });

    if (!org) return { data: [] };

    const units = await withTenantContext(org.id, (tx) =>
      tx.unit.findMany({
        where: {
          organizationId: org.id,
          isListed: true,
          deletedAt: null,
          ...(minBeds ? { bedrooms: { gte: Number(minBeds) } } : {}),
          ...(maxRentCents ? { marketRentCents: { lte: Number(maxRentCents) } } : {}),
          property: {
            deletedAt: null,
            ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
          },
        },
        include: { property: true },
        orderBy: { marketRentCents: 'asc' },
      }),
    );

    return { data: units };
  }

  @Get('listings/:unitId')
  async getListingDetail(@Param('unitId') unitId: string, @Query('slug') slug?: string) {
    if (isLocalDemoMode()) {
      const unit = this.demo.units.find((u) => u.id === unitId && u.isListed);
      if (!unit) throw new NotFoundException('Listing not found');
      const property = this.demo.properties.find((p) => p.id === unit.propertyId)!;
      return { data: { ...unit, property } };
    }

    const org = slug
      ? await prisma.organization.findFirst({ where: { slug, deletedAt: null } })
      : await prisma.organization.findFirst({ where: { deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const unit = await withTenantContext(org.id, (tx) =>
      tx.unit.findFirst({
        where: { id: unitId, organizationId: org.id, isListed: true, deletedAt: null },
        include: { property: true },
      }),
    );
    if (!unit) throw new NotFoundException('Listing not found');
    return { data: unit };
  }

  @Post('rent-analysis')
  async submitRentAnalysis(
    @Query('slug') slug: string | undefined,
    @Body(new ZodValidationPipe(RentAnalysisInputSchema)) body: RentAnalysisInput,
  ) {
    const baseRent = 950 + body.bedrooms * 320 + body.bathrooms * 150 + Math.round(body.sqft * 0.55);
    const conditionMult =
      body.condition === 'TURNKEY' ? 1.12 : body.condition === 'GOOD' ? 1.0 : 0.88;
    const mid = Math.round((baseRent * conditionMult) / 25) * 25;
    const minCents = (mid - 150) * 100;
    const maxCents = (mid + 150) * 100;

    if (isLocalDemoMode()) {
      const leadId = `lead-${Date.now()}`;
      this.demo.crmLeads.unshift({
        id: leadId,
        organizationId: this.demo.orgId,
        source: 'RENT_ANALYSIS',
        ownerName: body.ownerName,
        email: body.email.toLowerCase(),
        phone: body.phone,
        propertyAddress: `${body.addressLine1}, ${body.city}, ${body.state} ${body.zipCode}`,
        estimatedRentMinCents: minCents,
        estimatedRentMaxCents: maxCents,
        stage: 'NEW',
        createdAt: new Date().toISOString(),
      });
      return {
        data: {
          leadId,
          estimatedRentMinCents: minCents,
          estimatedRentMaxCents: maxCents,
          companyName: 'ABC Property Management',
        },
      };
    }

    const org = slug
      ? await prisma.organization.findFirst({ where: { slug, deletedAt: null } })
      : await prisma.organization.findFirst({ where: { deletedAt: null } });
    if (!org) throw new NotFoundException('Company workspace not found');

    const lead = await withTenantContext(org.id, (tx) =>
      tx.crmLead.create({
        data: {
          organizationId: org.id,
          source: 'RENT_ANALYSIS',
          ownerName: body.ownerName,
          email: body.email.toLowerCase(),
          phone: body.phone,
          propertyAddress: `${body.addressLine1}, ${body.city}, ${body.state} ${body.zipCode}`,
          estimatedRentMinCents: minCents,
          estimatedRentMaxCents: maxCents,
          stage: 'NEW',
          metadataJson: body as object,
        },
      }),
    );

    return {
      data: {
        leadId: lead.id,
        estimatedRentMinCents: minCents,
        estimatedRentMaxCents: maxCents,
        companyName: org.name,
      },
    };
  }

  @Post('showings')
  @UsePipes(new ZodValidationPipe(BookShowingSchema))
  async bookShowing(@Body() body: { unitId: string; attendeeName: string; attendeeEmail: string; preferredDate: string }) {
    const selected = new Date(body.preferredDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isNaN(selected.getTime()) || selected < today) {
      throw new NotFoundException('Please select today or a future date for your showing.');
    }
    const appointmentId = `SHW-${Date.now().toString(36).toUpperCase()}`;
    if (isLocalDemoMode()) {
      this.demo.showings.unshift({
        id: appointmentId,
        unitId: body.unitId,
        attendeeName: body.attendeeName,
        attendeeEmail: body.attendeeEmail,
        preferredDate: body.preferredDate,
        status: 'CONFIRMED',
      });
    }
    return {
      data: {
        appointmentId,
        status: 'CONFIRMED',
        ...body,
      },
    };
  }

  @Get('showings')
  async listShowings() {
    return { data: isLocalDemoMode() ? this.demo.showings : [] };
  }

  @Post('applications')
  async submitApplication(
    @Query('slug') slug: string | undefined,
    @Req() req: Request,
    @Body(new ZodValidationPipe(SubmitApplicationSchema))
    body: {
      unitId: string;
      fullName: string;
      email: string;
      phone: string;
      incomeMonthlyCents: number;
      moveInDate: string;
      fcraConsentSigned: boolean;
    },
  ) {
    if (isLocalDemoMode()) {
      const id = `app-${Date.now()}`;
      this.demo.applications.unshift({
        id,
        organizationId: this.demo.orgId,
        unitId: body.unitId,
        status: 'SUBMITTED',
        incomeMonthlyCents: body.incomeMonthlyCents,
        moveInDate: body.moveInDate,
        fcraConsentSignedAt: new Date().toISOString(),
        decisionReasonCode: null,
        decisionNotes: `Applicant: ${body.fullName} (${body.email}, ${body.phone})`,
        screeningRecords: [],
      });
      return { data: { id, status: 'SUBMITTED' } };
    }

    const org = slug
      ? await prisma.organization.findFirst({ where: { slug, deletedAt: null } })
      : await prisma.organization.findFirst({ where: { deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const app = await withTenantContext(org.id, (tx) =>
      tx.application.create({
        data: {
          organizationId: org.id,
          unitId: body.unitId,
          status: ApplicationStatus.SUBMITTED,
          incomeMonthlyCents: body.incomeMonthlyCents,
          moveInDate: new Date(body.moveInDate),
          fcraConsentSignedAt: new Date(),
          fcraConsentIp: req.ip || '127.0.0.1',
          decisionNotes: `Applicant: ${body.fullName} (${body.email}, ${body.phone})`,
        },
      }),
    );
    return { data: app };
  }

  @Post('demo-requests')
  @UsePipes(new ZodValidationPipe(DemoRequestSchema))
  async createDemoRequest(@Body() body: Record<string, unknown>) {
    return {
      data: {
        referenceId: `DEMO-${Date.now().toString(36).toUpperCase()}`,
        receivedAt: new Date().toISOString(),
        summary: body,
      },
    };
  }
}

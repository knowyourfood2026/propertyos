import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import { prisma, withTenantContext } from '@propertyos/db';
import { PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';

@Controller()
export class BillingController {
  @Get('billing/subscription')
  @UseGuards(AuthGuard, PolicyGuard)
  @RequirePermissions(PERMISSIONS.ORG_SETTINGS_WRITE)
  async getSubscription(@CurrentUser() user: AccessTokenPayload) {
    const subscription = await withTenantContext(user.orgId!, (tx) =>
      tx.subscription.findFirst({
        where: { organizationId: user.orgId! },
        include: { plan: true },
      }),
    );
    return { data: subscription };
  }

  @Post('webhooks/stripe-billing')
  async handleStripeBillingWebhook(
    @Headers('stripe-signature') signature: string | undefined,
    @Body() payload: { id?: string; type?: string; data?: unknown },
  ) {
    const eventId = payload.id || `evt_local_${Date.now()}`;
    const existing = await prisma.webhookEvent.findUnique({
      where: { externalEventId: eventId },
    });
    if (existing) {
      return { data: { received: true, deduplicated: true } };
    }

    await prisma.webhookEvent.create({
      data: {
        provider: 'STRIPE_BILLING',
        externalEventId: eventId,
        eventType: payload.type || 'unknown',
        payloadJson: (payload as object) ?? {},
      },
    });

    return {
      data: {
        received: true,
        deduplicated: false,
        signaturePresent: Boolean(signature),
      },
    };
  }
}

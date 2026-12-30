import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  JournalSourceType,
  JournalStatus,
  PaymentIntentStatus,
  prisma,
  withTenantContext,
} from '@propertyos/db';
import { CreatePaymentIntentSchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller()
export class PaymentsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('payments')
  @UseGuards(AuthGuard, PolicyGuard)
  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  async listPayments(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.payments };
    const payments = await withTenantContext(user.orgId!, (tx) =>
      tx.paymentIntentRecord.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { createdAt: 'desc' },
      }),
    );
    return { data: payments };
  }

  @Post('payments/intents')
  @UseGuards(AuthGuard, PolicyGuard)
  @RequirePermissions(PERMISSIONS.PAYMENT_INITIATE)
  async createPaymentIntent(
    @CurrentUser() user: AccessTokenPayload,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body(new ZodValidationPipe(CreatePaymentIntentSchema))
    body: {
      leaseId: string;
      payerTenantId: string;
      amountCents: number;
      paymentMethodType: 'ACH' | 'CARD';
    },
  ) {
    if (!idempotencyKey) {
      throw new BadRequestException('Idempotency-Key header is required for payment requests.');
    }

    if (isLocalDemoMode()) {
      const payment = {
        id: `pay-${Date.now()}`,
        organizationId: user.orgId!,
        leaseId: body.leaseId,
        amountCents: body.amountCents,
        paymentMethodType: body.paymentMethodType,
        status: 'SUCCEEDED',
        stripePaymentIntentId: `pi_demo_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      this.demo.payments.unshift(payment);
      const trustCash = this.demo.accounts.find((a) => a.code === '1010');
      const rentalInc = this.demo.accounts.find((a) => a.code === '4100');
      if (trustCash && rentalInc) {
        this.demo.journalEntries.unshift({
          id: `je-${Date.now()}`,
          organizationId: user.orgId!,
          entryNumber: `JE-PAY-${Date.now().toString(36).toUpperCase()}`,
          entryDate: new Date().toISOString(),
          description: `Rent payment (${payment.paymentMethodType})`,
          sourceType: 'PAYMENT',
          status: 'POSTED',
          reversesEntryId: null,
          lines: [
            { id: `ld-${Date.now()}`, debitCents: body.amountCents, creditCents: 0, account: { code: trustCash.code, name: trustCash.name } },
            { id: `lc-${Date.now()}`, debitCents: 0, creditCents: body.amountCents, account: { code: rentalInc.code, name: rentalInc.name } },
          ],
        });
      }
      return { data: payment };
    }

    const record = await withTenantContext(user.orgId!, async (tx) => {
      const existing = await tx.paymentIntentRecord.findUnique({
        where: {
          organizationId_idempotencyKey: {
            organizationId: user.orgId!,
            idempotencyKey,
          },
        },
      });
      if (existing) return existing;

      return tx.paymentIntentRecord.create({
        data: {
          organizationId: user.orgId!,
          leaseId: body.leaseId,
          payerTenantId: body.payerTenantId,
          idempotencyKey,
          stripePaymentIntentId: `pi_local_${Date.now().toString(36)}`,
          amountCents: body.amountCents,
          paymentMethodType: body.paymentMethodType,
          status: PaymentIntentStatus.PROCESSING,
        },
      });
    });

    return { data: record };
  }

  @Post('webhooks/stripe-connect')
  async handleStripeConnectWebhook(
    @Body()
    payload: {
      id?: string;
      type?: string;
      data?: { object?: { id?: string; amount_received?: number } };
    },
  ) {
    const eventId = payload.id || `evt_connect_${Date.now()}`;
    const existing = await prisma.webhookEvent.findUnique({
      where: { externalEventId: eventId },
    });
    if (existing) {
      return { data: { received: true, deduplicated: true } };
    }

    await prisma.webhookEvent.create({
      data: {
        provider: 'STRIPE_CONNECT',
        externalEventId: eventId,
        eventType: payload.type || 'unknown',
        payloadJson: (payload as object) ?? {},
      },
    });

    const stripeIntentId = payload.data?.object?.id;
    if (stripeIntentId) {
      const payment = await prisma.paymentIntentRecord.findUnique({
        where: { stripePaymentIntentId: stripeIntentId },
      });

      if (payment) {
        await withTenantContext(payment.organizationId, async (tx) => {
          if (payload.type === 'payment_intent.succeeded') {
            await tx.paymentIntentRecord.update({
              where: { id: payment.id },
              data: { status: PaymentIntentStatus.SUCCEEDED, settledAt: new Date() },
            });

            const trustCash = await tx.account.findFirst({
              where: { organizationId: payment.organizationId, code: '1010' },
            });
            const rentalIncome = await tx.account.findFirst({
              where: { organizationId: payment.organizationId, code: '4100' },
            });

            if (trustCash && rentalIncome) {
              const now = new Date();
              const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
              await tx.journalEntry.create({
                data: {
                  organizationId: payment.organizationId,
                  entryNumber: `JE-PAY-${Date.now().toString(36).toUpperCase()}`,
                  entryDate: now,
                  accountingPeriod: period,
                  description: `Rent payment settled (${stripeIntentId})`,
                  sourceType: JournalSourceType.PAYMENT,
                  sourceId: payment.id,
                  status: JournalStatus.POSTED,
                  postedAt: now,
                  lines: {
                    create: [
                      {
                        organizationId: payment.organizationId,
                        accountId: trustCash.id,
                        leaseId: payment.leaseId,
                        debitCents: BigInt(payment.amountCents),
                        creditCents: BigInt(0),
                      },
                      {
                        organizationId: payment.organizationId,
                        accountId: rentalIncome.id,
                        leaseId: payment.leaseId,
                        debitCents: BigInt(0),
                        creditCents: BigInt(payment.amountCents),
                      },
                    ],
                  },
                },
              });
            }
          } else if (
            payload.type === 'payment_intent.payment_failed' ||
            payload.type === 'charge.dispute.created'
          ) {
            await tx.paymentIntentRecord.update({
              where: { id: payment.id },
              data: {
                status:
                  payload.type === 'charge.dispute.created'
                    ? PaymentIntentStatus.DISPUTED
                    : PaymentIntentStatus.FAILED,
                failureCode: payload.type,
              },
            });
          }
        });
      }
    }

    return { data: { received: true, deduplicated: false } };
  }
}

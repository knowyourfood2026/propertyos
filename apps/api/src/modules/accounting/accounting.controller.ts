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
import { AccountType, JournalSourceType, JournalStatus, withTenantContext } from '@propertyos/db';
import { CreateJournalEntrySchema, PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

const DEFAULT_COA: Array<{ code: string; name: string; type: AccountType; isTrustAccount?: boolean }> = [
  { code: '1000', name: 'Operating Cash', type: AccountType.ASSET },
  { code: '1010', name: 'Trust / Escrow Cash', type: AccountType.ASSET, isTrustAccount: true },
  { code: '1020', name: 'Security Deposit Trust Cash', type: AccountType.ASSET, isTrustAccount: true },
  { code: '1200', name: 'Accounts Receivable - Rent', type: AccountType.ASSET },
  { code: '2100', name: 'Security Deposit Liability', type: AccountType.LIABILITY },
  { code: '2200', name: 'Owner Funds Payable', type: AccountType.LIABILITY },
  { code: '2300', name: 'Accounts Payable - Vendors', type: AccountType.LIABILITY },
  { code: '4000', name: 'Management Fee Income', type: AccountType.INCOME },
  { code: '4100', name: 'Rental Income (Owner Pass-Through)', type: AccountType.INCOME },
  { code: '4200', name: 'Late Fee Income', type: AccountType.INCOME },
  { code: '5100', name: 'Maintenance & Repairs Expense', type: AccountType.EXPENSE },
];

@Controller('accounting')
@UseGuards(AuthGuard, PolicyGuard)
export class AccountingController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('accounts')
  @RequirePermissions(PERMISSIONS.REPORT_READ)
  async listAccounts(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.accounts };
    const accounts = await withTenantContext(user.orgId!, (tx) =>
      tx.account.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { code: 'asc' },
      }),
    );
    return { data: accounts };
  }

  @Post('accounts/init-defaults')
  @RequirePermissions(PERMISSIONS.LEDGER_POST)
  async initDefaultAccounts(@CurrentUser() user: AccessTokenPayload) {
    const created = await withTenantContext(user.orgId!, async (tx) => {
      for (const acc of DEFAULT_COA) {
        await tx.account.upsert({
          where: { organizationId_code: { organizationId: user.orgId!, code: acc.code } },
          update: {},
          create: {
            organizationId: user.orgId!,
            code: acc.code,
            name: acc.name,
            type: acc.type,
            isSystem: true,
            isTrustAccount: Boolean(acc.isTrustAccount),
          },
        });
      }
      return tx.account.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { code: 'asc' },
      });
    });
    return { data: created };
  }

  @Get('journal-entries')
  @RequirePermissions(PERMISSIONS.REPORT_READ)
  async listJournalEntries(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) return { data: this.demo.journalEntries };
    const entries = await withTenantContext(user.orgId!, (tx) =>
      tx.journalEntry.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { entryDate: 'desc' },
        take: 100,
        include: {
          lines: { include: { account: true } },
        },
      }),
    );
    // Convert BigInt cents to number for JSON serialization
    const serialized = entries.map((e) => ({
      ...e,
      lines: e.lines.map((l) => ({
        ...l,
        debitCents: Number(l.debitCents),
        creditCents: Number(l.creditCents),
      })),
    }));
    return { data: serialized };
  }

  @Post('journal-entries')
  @RequirePermissions(PERMISSIONS.LEDGER_POST)
  async postJournalEntry(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(CreateJournalEntrySchema))
    body: {
      entryDate: string;
      description: string;
      sourceType: JournalSourceType;
      lines: Array<{
        accountId: string;
        propertyId?: string;
        ownerId?: string;
        leaseId?: string;
        vendorId?: string;
        debitCents: number;
        creditCents: number;
      }>;
    },
  ) {
    let totalDebit = 0;
    let totalCredit = 0;
    for (const line of body.lines) {
      if ((line.debitCents > 0 && line.creditCents > 0) || (line.debitCents === 0 && line.creditCents === 0)) {
        throw new BadRequestException('Each ledger line must have either a positive debit OR a positive credit.');
      }
      totalDebit += line.debitCents;
      totalCredit += line.creditCents;
    }

    if (totalDebit !== totalCredit || totalDebit === 0) {
      throw new BadRequestException(
        `Unbalanced journal entry: debits (${totalDebit}) !== credits (${totalCredit}).`,
      );
    }

    const entry = await withTenantContext(user.orgId!, async (tx) => {
      const dateObj = new Date(body.entryDate);
      const period = `${dateObj.getUTCFullYear()}-${String(dateObj.getUTCMonth() + 1).padStart(2, '0')}`;
      const entryNumber = `JE-${Date.now().toString(36).toUpperCase()}`;

      const created = await tx.journalEntry.create({
        data: {
          organizationId: user.orgId!,
          entryNumber,
          entryDate: dateObj,
          accountingPeriod: period,
          description: body.description,
          sourceType: body.sourceType,
          status: JournalStatus.POSTED,
          postedBy: user.sub,
          postedAt: new Date(),
          lines: {
            create: body.lines.map((l) => ({
              organizationId: user.orgId!,
              accountId: l.accountId,
              propertyId: l.propertyId,
              ownerId: l.ownerId,
              leaseId: l.leaseId,
              vendorId: l.vendorId,
              debitCents: BigInt(l.debitCents),
              creditCents: BigInt(l.creditCents),
            })),
          },
        },
        include: { lines: true },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'JOURNAL_ENTRY_POSTED',
          entityType: 'JournalEntry',
          entityId: created.id,
          afterJson: { entryNumber, totalDebit },
        },
      });

      return {
        ...created,
        lines: created.lines.map((l) => ({
          ...l,
          debitCents: Number(l.debitCents),
          creditCents: Number(l.creditCents),
        })),
      };
    });

    return { data: entry };
  }

  @Post('journal-entries/:id/reverse')
  @RequirePermissions(PERMISSIONS.LEDGER_REVERSE)
  async reverseJournalEntry(@CurrentUser() user: AccessTokenPayload, @Param('id') id: string) {
    const reversal = await withTenantContext(user.orgId!, async (tx) => {
      const orig = await tx.journalEntry.findFirst({
        where: { id, organizationId: user.orgId! },
        include: { lines: true },
      });
      if (!orig) throw new NotFoundException('Journal entry not found');

      const alreadyReversed = await tx.journalEntry.findFirst({
        where: { organizationId: user.orgId!, reversesEntryId: id },
      });
      if (alreadyReversed) {
        throw new BadRequestException('Journal entry has already been reversed');
      }

      const now = new Date();
      const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      const entryNumber = `REV-${Date.now().toString(36).toUpperCase()}`;

      const created = await tx.journalEntry.create({
        data: {
          organizationId: user.orgId!,
          entryNumber,
          entryDate: now,
          accountingPeriod: period,
          description: `Reversal of ${orig.entryNumber}: ${orig.description}`,
          sourceType: JournalSourceType.REVERSAL,
          sourceId: orig.id,
          reversesEntryId: orig.id,
          status: JournalStatus.POSTED,
          postedBy: user.sub,
          postedAt: now,
          lines: {
            create: orig.lines.map((l) => ({
              organizationId: user.orgId!,
              accountId: l.accountId,
              propertyId: l.propertyId,
              ownerId: l.ownerId,
              leaseId: l.leaseId,
              vendorId: l.vendorId,
              debitCents: l.creditCents,
              creditCents: l.debitCents,
            })),
          },
        },
        include: { lines: true },
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.orgId!,
          actorUserId: user.sub,
          action: 'JOURNAL_ENTRY_REVERSED',
          entityType: 'JournalEntry',
          entityId: created.id,
          afterJson: { reversesEntryId: orig.id },
        },
      });

      return {
        ...created,
        lines: created.lines.map((l) => ({
          ...l,
          debitCents: Number(l.debitCents),
          creditCents: Number(l.creditCents),
        })),
      };
    });

    return { data: reversal };
  }
}

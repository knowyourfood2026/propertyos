import { Controller, Get, UseGuards } from '@nestjs/common';
import { withTenantContext } from '@propertyos/db';
import { PERMISSIONS } from '@propertyos/types';
import { AuthGuard, CurrentUser, PolicyGuard, RequirePermissions } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('reports')
@UseGuards(AuthGuard, PolicyGuard)
@RequirePermissions(PERMISSIONS.REPORT_READ)
export class ReportsController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get('trial-balance')
  async trialBalance(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      const rows = this.demo.accounts.map((a) => {
        const lines = this.demo.journalEntries.flatMap((je) => je.lines).filter((l) => l.account.code === a.code);
        const debitCents = lines.reduce((s, l) => s + l.debitCents, 0);
        const creditCents = lines.reduce((s, l) => s + l.creditCents, 0);
        return { accountId: a.id, code: a.code, name: a.name, type: a.type, debitCents, creditCents, netCents: debitCents - creditCents };
      });
      const totalDebitsCents = rows.reduce((s, r) => s + r.debitCents, 0);
      const totalCreditsCents = rows.reduce((s, r) => s + r.creditCents, 0);
      return { data: { rows, totalDebitsCents, totalCreditsCents, balanced: totalDebitsCents === totalCreditsCents } };
    }
    return withTenantContext(user.orgId!, async (tx) => {
      const accounts = await tx.account.findMany({
        where: { organizationId: user.orgId! },
        orderBy: { code: 'asc' },
        include: {
          ledgerLines: {
            select: { debitCents: true, creditCents: true },
          },
        },
      });

      const rows = accounts.map((a) => {
        const debitCents = a.ledgerLines.reduce((s, l) => s + Number(l.debitCents), 0);
        const creditCents = a.ledgerLines.reduce((s, l) => s + Number(l.creditCents), 0);
        return {
          accountId: a.id,
          code: a.code,
          name: a.name,
          type: a.type,
          debitCents,
          creditCents,
          netCents: debitCents - creditCents,
        };
      });

      const totalDebitsCents = rows.reduce((s, r) => s + r.debitCents, 0);
      const totalCreditsCents = rows.reduce((s, r) => s + r.creditCents, 0);

      return {
        data: {
          rows,
          totalDebitsCents,
          totalCreditsCents,
          balanced: totalDebitsCents === totalCreditsCents,
        },
      };
    });
  }
}

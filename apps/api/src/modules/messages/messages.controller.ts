import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { DemoStoreService, isLocalDemoMode } from '../../common/demo/demo-store.service';

@Controller('messages')
@UseGuards(AuthGuard)
export class MessagesController {
  constructor(private readonly demo: DemoStoreService) {}

  @Get()
  async list(@CurrentUser() user: AccessTokenPayload) {
    if (isLocalDemoMode()) {
      return { data: this.demo.messages.filter((m) => m.organizationId === user.orgId) };
    }
    return { data: [] };
  }

  @Post()
  async send(
    @CurrentUser() user: AccessTokenPayload,
    @Body() body: { channel: 'EMAIL' | 'SMS' | 'PORTAL'; recipient: string; subject: string; body: string },
  ) {
    const msg = {
      id: `msg-${Date.now()}`,
      organizationId: user.orgId!,
      channel: body.channel || 'EMAIL',
      recipient: body.recipient,
      subject: body.subject,
      body: body.body,
      createdAt: new Date().toISOString(),
    };
    if (isLocalDemoMode()) {
      this.demo.messages.unshift(msg);
      this.demo.logAudit(user.orgId!, `MESSAGE_SENT_${msg.channel}`, 'Message');
    }
    return { data: msg };
  }
}

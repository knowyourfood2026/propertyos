import { Body, Controller, Get, Post, Res, UseGuards, UsePipes } from '@nestjs/common';
import { Response } from 'express';
import {
  LoginInput,
  LoginSchema,
  RegisterOrgInput,
  RegisterOrgSchema,
  SwitchContextSchema,
} from '@propertyos/types';
import { AuthService } from './auth.service';
import { AuthGuard, CurrentUser } from '../../common/auth/auth.guards';
import { AccessTokenPayload } from '../../common/auth/jwt.util';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookie(res: Response, token: string) {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('propertyos_access_token', token, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      maxAge: 8 * 60 * 60 * 1000,
    });
  }

  @Post('register-org')
  @UsePipes(new ZodValidationPipe(RegisterOrgSchema))
  async registerOrg(@Body() body: RegisterOrgInput, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.registerOrganization(body);
    this.setAuthCookie(res, result.accessToken);
    return { data: result };
  }

  @Post('register-member')
  async registerMember(
    @Body()
    body: {
      fullName: string;
      email: string;
      password: string;
      roleCode: 'OWNER' | 'TENANT' | 'VENDOR';
      companySlug?: string;
    },
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.registerMember(body);
    this.setAuthCookie(res, result.accessToken);
    return { data: result };
  }

  @Post('login')
  @UsePipes(new ZodValidationPipe(LoginSchema))
  async login(@Body() body: LoginInput, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(body);
    this.setAuthCookie(res, result.accessToken);
    return { data: result };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('propertyos_access_token');
    return { data: { loggedOut: true } };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: AccessTokenPayload) {
    const summary = await this.authService.getUserSummary(user.sub, user.orgId, user.roleCode);
    return { data: summary };
  }

  @Post('switch-context')
  @UseGuards(AuthGuard)
  async switchContext(
    @CurrentUser() user: AccessTokenPayload,
    @Body(new ZodValidationPipe(SwitchContextSchema))
    body: { organizationId: string; membershipId?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.switchContext(
      user,
      body.organizationId,
      body.membershipId,
    );
    this.setAuthCookie(res, result.accessToken);
    return { data: result };
  }
}

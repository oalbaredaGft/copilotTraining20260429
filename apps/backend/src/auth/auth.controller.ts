import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { MockAuthProvider } from './mock-auth.provider';
import { Public } from './public.decorator';
import { LoginBodySchema } from '@iot/contracts';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: MockAuthProvider) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() body: unknown): { token: string; user: unknown } {
    const parsed = LoginBodySchema.safeParse(body);
    if (!parsed.success) throw new UnauthorizedException('invalid_body');
    const result = this.auth.login(parsed.data.username, parsed.data.password);
    if (!result) throw new UnauthorizedException('invalid_credentials');
    return result;
  }
}

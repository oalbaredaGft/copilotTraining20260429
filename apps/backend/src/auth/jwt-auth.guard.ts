import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { PUBLIC_KEY } from './public.decorator';
import { MockAuthProvider } from './mock-auth.provider';
import type { AuthUser } from '@iot/contracts';

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: MockAuthProvider,
  ) {}

  canActivate(ctx: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = this.extractToken(req);
    if (!token) throw new UnauthorizedException('missing_token');
    const user = this.auth.verify(token);
    if (!user) throw new UnauthorizedException('invalid_token');
    req.user = user;
    return true;
  }

  private extractToken(req: AuthedRequest): string | null {
    const header = req.headers['authorization'];
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice(7);
    }
    // SSE clients can pass token via query because EventSource cannot set headers
    const q = req.query?.['token'];
    if (typeof q === 'string' && q.length > 0) return q;
    return null;
  }
}

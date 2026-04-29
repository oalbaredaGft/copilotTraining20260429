import { Injectable, Logger } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import type { AuthUser, Role } from '@iot/contracts';

interface MockUser {
  user_id: string;
  username: string;
  password: string;
  role: Role;
}

/**
 * MockAuthProvider: simula un proveedor OAuth/IDP externo.
 * Reemplazable por un AuthProviderPort real (OIDC) en fase de crecimiento.
 */
@Injectable()
export class MockAuthProvider {
  private readonly logger = new Logger(MockAuthProvider.name);
  private readonly secret = process.env.JWT_SECRET ?? 'dev-mvp-secret-change-me';
  private readonly users: MockUser[] = [
    { user_id: 'u-viewer', username: 'viewer', password: 'viewer', role: 'viewer' },
    { user_id: 'u-operator', username: 'operator', password: 'operator', role: 'operator' },
    { user_id: 'u-admin', username: 'admin', password: 'admin', role: 'admin' },
  ];

  login(username: string, password: string): { token: string; user: AuthUser } | null {
    const u = this.users.find((x) => x.username === username && x.password === password);
    if (!u) {
      this.logger.warn(`login failed username=${username}`);
      return null;
    }
    const user: AuthUser = { user_id: u.user_id, username: u.username, role: u.role };
    const token = jwt.sign(user, this.secret, { expiresIn: '8h' });
    return { token, user };
  }

  verify(token: string): AuthUser | null {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload & AuthUser;
      return { user_id: payload.user_id, username: payload.username, role: payload.role };
    } catch {
      return null;
    }
  }
}

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const cookieName = process.env.SESSION_COOKIE_NAME || 'pidan_session';
    const token = req.cookies?.[cookieName];

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.authService.validateSession(token);
    if (!user) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    if (user.statusId !== 1) {
      throw new UnauthorizedException(
        user.statusId === 2
          ? 'Account is pending administrator approval'
          : 'Account is inactive',
      );
    }

    req.user = user;
    req.sessionToken = token;
    return true;
  }
}

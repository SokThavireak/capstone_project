import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, RoleCode } from '../decorators/roles.decorator';
import { User } from '../../users/entities/user.entity';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<RoleCode[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest();
    const user: User | undefined = req.user;
    if (!user || !user.group) {
      throw new ForbiddenException('Access denied');
    }

    const userRole = user.group.code as RoleCode;
    if (!requiredRoles.includes(userRole)) {
      await this.auditService.log({
        actorId: user.id,
        userName: user.name,
        actorRole: userRole,
        action: 'ACCESS_DENIED',
        entityType: 'endpoint',
        entityId: `${req.method} ${req.path}`,
        outcome: 'denied',
        reasonCode: 'FORBIDDEN_ROLE',
        requestId: req.requestId || null,
        description: `Denied ${userRole} access to ${req.method} ${req.path}`,
        metadata: { required_roles: requiredRoles },
      });
      throw new ForbiddenException(
        `Role ${userRole} does not have permission for this action`,
      );
    }
    return true;
  }
}

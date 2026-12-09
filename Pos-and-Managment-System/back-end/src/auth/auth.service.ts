import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { User } from '../users/entities/user.entity';
import { UserGroup } from '../users/entities/user-group.entity';
import { UserSession } from './entities/user-session.entity';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroup)
    private readonly groupRepo: Repository<UserGroup>,
    @InjectRepository(UserSession)
    private readonly sessionRepo: Repository<UserSession>,
    private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUsername = await this.userRepo.findOne({
      where: { username: dto.username.trim() },
    });
    if (existingUsername) {
      throw new ConflictException({
        message: 'Username already exists',
        errors: { username: ['Username is already taken'] },
      });
    }

    const existingEmail = await this.userRepo.findOne({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (existingEmail) {
      throw new ConflictException({
        message: 'Email already exists',
        errors: { email: ['Email is already registered'] },
      });
    }

    let cashierGroup = await this.groupRepo.findOne({
      where: { code: 'CASHIER' },
    });
    if (!cashierGroup) {
      cashierGroup = await this.groupRepo.save(
        this.groupRepo.create({
          name: 'Boutique Cashier',
          code: 'CASHIER',
          description: 'POS sales terminal, customer orders, returns, and receipt printing',
          status: 1,
        }),
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      name: dto.name.trim(),
      username: dto.username.trim(),
      email: dto.email.trim().toLowerCase(),
      phone: dto.phone?.trim() || '',
      passwordHash,
      groupId: cashierGroup.id,
      statusId: 2, // Pending administrator approval
    });

    const saved = await this.userRepo.save(user);

    await this.auditService.log({
      actorId: saved.id,
      userName: saved.name,
      action: 'STAFF_REGISTERED',
      description: `New staff registration (${saved.username}) awaiting administrator approval`,
    });

    return {
      id: saved.id,
      name: saved.name,
      username: saved.username,
      email: saved.email,
      status_id: saved.statusId,
      message: 'Registration submitted. Please wait for administrator approval.',
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.username.trim();
    const user = await this.userRepo.findOne({
      where: [
        { username: identifier },
        { email: identifier.toLowerCase() },
      ],
      relations: ['group'],
    });

    if (!user) {
      await this.auditService.log({
        actorId: null,
        userName: 'Anonymous',
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        outcome: 'failed',
        reasonCode: 'INVALID_CREDENTIALS',
        description: 'Failed login attempt (unknown username or email)',
      });
      throw new UnauthorizedException('Invalid username or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      await this.auditService.log({
        actorId: null,
        userName: 'Anonymous',
        action: 'LOGIN_FAILED',
        entityType: 'auth',
        outcome: 'failed',
        reasonCode: 'INVALID_CREDENTIALS',
        description: 'Failed login attempt (invalid password)',
      });
      throw new UnauthorizedException('Invalid username or password');
    }

    if (user.statusId === 2) {
      await this.auditService.log({
        actorId: user.id,
        userName: user.name,
        actorRole: user.group?.code || null,
        action: 'LOGIN_FAILED',
        entityType: 'user',
        entityId: user.id,
        outcome: 'denied',
        reasonCode: 'ACCOUNT_PENDING',
        description: `Blocked login for pending staff account ${user.username}`,
      });
      throw new UnauthorizedException(
        'Your account is pending administrator approval.',
      );
    }
    if (user.statusId !== 1) {
      await this.auditService.log({
        actorId: user.id,
        userName: user.name,
        actorRole: user.group?.code || null,
        action: 'LOGIN_FAILED',
        entityType: 'user',
        entityId: user.id,
        outcome: 'denied',
        reasonCode: 'ACCOUNT_INACTIVE',
        description: `Blocked login for inactive staff account ${user.username}`,
      });
      throw new UnauthorizedException('Your account is inactive.');
    }
    if (!user.group || user.group.status !== 1) {
      throw new UnauthorizedException('Your assigned role group is inactive.');
    }

    const ttlHours = Number(process.env.SESSION_TTL_HOURS || 24);
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
    const token = randomBytes(32).toString('hex');
    const session = this.sessionRepo.create({
      id: this.hashSessionToken(token),
      userId: user.id,
      expiresAt,
    });
    await this.sessionRepo.save(session);

    await this.auditService.log({
      actorId: user.id,
      userName: user.name,
      action: 'LOGIN',
      description: `Staff session started for ${user.username} (${user.group.code})`,
    });

    return {
      token,
      expiresAt,
      user: this.sanitizeUser(user),
    };
  }

  async logout(token?: string) {
    if (token) {
      await this.sessionRepo.delete({ id: this.hashSessionToken(token) });
    }
    return { success: true };
  }

  async validateSession(token: string): Promise<User | null> {
    if (!token) return null;
    const session = await this.sessionRepo.findOne({
      where: { id: this.hashSessionToken(token) },
      relations: ['user', 'user.group'],
    });
    if (!session) return null;
    if (session.expiresAt.getTime() < Date.now() || session.user.statusId !== 1 || session.user.group?.status !== 1) {
      await this.sessionRepo.delete({ id: session.id });
      return null;
    }
    return session.user;
  }

  private hashSessionToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  sanitizeUser(user: User) {
    return {
      id: user.id,
      group_id: user.groupId,
      role: user.group?.code || 'CASHIER',
      group_name: user.group?.name || '',
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      status_id: user.statusId,
    };
  }
}

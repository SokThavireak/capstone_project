import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { UserGroup } from './entities/user-group.entity';
import {
  CreateGroupDto,
  CreateUserDto,
  UpdateGroupDto,
  UpdateUserDto,
} from './dto/users.dto';
import { AuditService } from '../audit/audit.service';
import { UserSession } from '../auth/entities/user-session.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroup)
    private readonly groupRepo: Repository<UserGroup>,
    private readonly auditService: AuditService,
  ) {}

  async listUsers() {
    const users = await this.userRepo.find({
      relations: ['group'],
      order: { id: 'ASC' },
    });
    return users.map((u) => this.mapUser(u));
  }

  async getUser(id: number) {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['group'],
    });
    if (!user) throw new NotFoundException('User not found');
    return this.mapUser(user);
  }

  async createUser(dto: CreateUserDto, actor: User) {
    const group = await this.groupRepo.findOne({ where: { id: dto.group_id } });
    if (!group) {
      throw new BadRequestException({
        message: 'Invalid group_id',
        errors: { group_id: ['Selected role group does not exist'] },
      });
    }

    const dupUsername = await this.userRepo.findOne({
      where: { username: dto.username.trim() },
    });
    if (dupUsername) {
      throw new ConflictException({
        message: 'Duplicate username',
        errors: { username: ['Username already exists'] },
      });
    }

    const dupEmail = await this.userRepo.findOne({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (dupEmail) {
      throw new ConflictException({
        message: 'Duplicate email',
        errors: { email: ['Email already exists'] },
      });
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const saved = await this.userRepo.save(
      this.userRepo.create({
        groupId: dto.group_id,
        name: dto.name.trim(),
        username: dto.username.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone?.trim() || '',
        passwordHash,
        statusId: dto.status_id ?? 1,
      }),
    );

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'USER_CREATED',
      description: `Created staff account ${saved.username} (${group.name})`,
    });

    return this.getUser(saved.id);
  }

  async updateUser(id: number, dto: UpdateUserDto, actor: User) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['group'] });
    if (!user) throw new NotFoundException('User not found');

    if (user.id === actor.id && dto.status_id !== undefined && dto.status_id !== 1) {
      throw new BadRequestException('Administrators cannot deactivate their own active account');
    }

    const isCurrentlyActiveAdmin = user.statusId === 1 && user.group?.code === 'ADMIN';
    if (isCurrentlyActiveAdmin) {
      const willBeInactive = dto.status_id !== undefined && dto.status_id !== 1;
      const targetGroup = dto.group_id !== undefined
        ? await this.groupRepo.findOne({ where: { id: dto.group_id } })
        : user.group;
      const willLoseAdminRole = targetGroup && targetGroup.code !== 'ADMIN';
      if (willBeInactive || willLoseAdminRole) {
        const activeAdmins = await this.userRepo
          .createQueryBuilder('u')
          .innerJoin('u.group', 'g')
          .where('u.statusId = 1')
          .andWhere('g.code = :code', { code: 'ADMIN' })
          .getCount();
        if (activeAdmins <= 1) {
          throw new BadRequestException('Cannot remove or deactivate the final active administrator');
        }
      }
    }
    const revokeSessions =
      (dto.group_id !== undefined && dto.group_id !== user.groupId) ||
      (dto.status_id !== undefined && dto.status_id !== user.statusId) ||
      Boolean(dto.password);

    if (dto.group_id !== undefined) {
      const group = await this.groupRepo.findOne({
        where: { id: dto.group_id },
      });
      if (!group) {
        throw new BadRequestException({
          message: 'Invalid group_id',
          errors: { group_id: ['Selected role group does not exist'] },
        });
      }
      user.groupId = dto.group_id;
      user.group = group;
    }

    if (dto.username !== undefined) {
      const dup = await this.userRepo.findOne({
        where: { username: dto.username.trim(), id: Not(id) },
      });
      if (dup) {
        throw new ConflictException({
          message: 'Duplicate username',
          errors: { username: ['Username already exists'] },
        });
      }
      user.username = dto.username.trim();
    }

    if (dto.email !== undefined) {
      const dup = await this.userRepo.findOne({
        where: { email: dto.email.trim().toLowerCase(), id: Not(id) },
      });
      if (dup) {
        throw new ConflictException({
          message: 'Duplicate email',
          errors: { email: ['Email already exists'] },
        });
      }
      user.email = dto.email.trim().toLowerCase();
    }

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.status_id !== undefined) user.statusId = dto.status_id;
    if (dto.password) {
      user.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    await this.userRepo.manager.transaction(async (manager) => {
      await manager.save(User, user);
      if (revokeSessions) await manager.delete(UserSession, { userId: id });
    });

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'USER_UPDATED',
      description: `Updated staff account ${user.username} (status=${user.statusId})`,
    });

    return this.getUser(id);
  }

  async retireUser(id: number, actor: User) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.id === actor.id) {
      throw new BadRequestException('Cannot retire your own active account');
    }
    user.statusId = 0;
    await this.userRepo.manager.transaction(async (manager) => {
      await manager.save(User, user);
      await manager.delete(UserSession, { userId: id });
    });

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'USER_RETIRED',
      description: `Retired staff account ${user.username}`,
    });

    return { success: true };
  }

  async listGroups() {
    return this.groupRepo.find({ order: { id: 'ASC' } });
  }

  async createGroup(dto: CreateGroupDto, actor: User) {
    const code = (dto.code || dto.name).trim().toUpperCase().replace(/\s+/g, '_');
    const dup = await this.groupRepo.findOne({
      where: [{ name: dto.name.trim() }, { code }],
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate group',
        errors: { name: ['Group name or code already exists'] },
      });
    }
    const saved = await this.groupRepo.save(
      this.groupRepo.create({
        name: dto.name.trim(),
        code,
        description: dto.description?.trim() || '',
        status: dto.status ?? 1,
      }),
    );

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'GROUP_CREATED',
      description: `Created role group ${saved.name}`,
    });

    return saved;
  }

  async updateGroup(id: number, dto: UpdateGroupDto, actor: User) {
    const group = await this.groupRepo.findOne({ where: { id } });
    if (!group) throw new NotFoundException('Group not found');
    const revokeSessions = dto.status !== undefined && dto.status !== group.status;

    if (dto.name !== undefined) {
      const dup = await this.groupRepo.findOne({
        where: { name: dto.name.trim(), id: Not(id) },
      });
      if (dup) {
        throw new ConflictException({
          message: 'Duplicate group name',
          errors: { name: ['Group name already exists'] },
        });
      }
      group.name = dto.name.trim();
    }
    if (dto.description !== undefined) group.description = dto.description.trim();
    if (dto.status !== undefined) group.status = dto.status;

    const saved = await this.groupRepo.manager.transaction(async (manager) => {
      const updated = await manager.save(UserGroup, group);
      if (revokeSessions) {
        await manager.createQueryBuilder().delete().from(UserSession)
          .where('user_id IN (SELECT id FROM users WHERE group_id = :id)', { id })
          .execute();
      }
      return updated;
    });
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'GROUP_UPDATED',
      description: `Updated role group ${saved.name}`,
    });
    return saved;
  }

  async deleteGroup(id: number, actor: User) {
    return this.groupRepo.manager.transaction(async (manager) => {
      const group = await manager.findOne(UserGroup, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!group) throw new NotFoundException('Group not found');
      if (['ADMIN', 'CASHIER', 'AUDITOR'].includes(group.code)) {
        throw new ConflictException('Built-in role groups cannot be deleted');
      }
      if (await manager.existsBy(User, { groupId: id })) {
        throw new ConflictException('Reassign the staff in this role group before deleting it');
      }
      await manager.delete(UserGroup, id);
      await this.auditService.log({
        actorId: actor.id,
        userName: actor.name,
        action: 'GROUP_DELETED',
        description: `Deleted unused role group ${group.name}`,
      }, manager);
      return { success: true };
    });
  }

  private mapUser(u: User) {
    return {
      id: u.id,
      group_id: u.groupId,
      role: u.group?.code || 'CASHIER',
      group_name: u.group?.name || '',
      name: u.name,
      username: u.username,
      email: u.email,
      phone: u.phone,
      status_id: u.statusId,
    };
  }
}

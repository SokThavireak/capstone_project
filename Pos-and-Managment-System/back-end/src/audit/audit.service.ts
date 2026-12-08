import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { ActivityLog } from './entities/activity-log.entity';

export interface AuditLogInput {
  actorId?: number | null;
  userName: string;
  actorRole?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | number | null;
  outcome?: 'success' | 'denied' | 'failed';
  reasonCode?: string | null;
  requestId?: string | null;
  description: string;
  metadata?: Record<string, any> | null;
}

const FORBIDDEN_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'session',
  'cookie',
  'authorization',
  'image',
  'csv',
  'csvcontent',
  'csv_content',
  'customer_phone',
  'customerphone',
  'phone',
]);

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(ActivityLog)
    private readonly repo: Repository<ActivityLog>,
  ) {}

  private sanitizeMetadata(
    meta?: Record<string, any> | null,
  ): Record<string, any> | null {
    if (!meta || typeof meta !== 'object') return null;
    const clean: Record<string, any> = {};
    for (const [k, v] of Object.entries(meta)) {
      if (FORBIDDEN_KEYS.has(k.toLowerCase())) continue;
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        clean[k] = v.map((item) =>
          item && typeof item === 'object' ? this.sanitizeMetadata(item) : item,
        );
      } else if (v && typeof v === 'object') {
        clean[k] = this.sanitizeMetadata(v);
      } else {
        clean[k] = v;
      }
    }
    return Object.keys(clean).length > 0 ? clean : null;
  }

  async log(input: AuditLogInput, manager?: EntityManager): Promise<ActivityLog> {
    const r = manager ? manager.getRepository(ActivityLog) : this.repo;
    const entry = r.create({
      eventId: randomUUID(),
      actorId: input.actorId ?? null,
      userName: input.userName,
      actorRole: input.actorRole ?? null,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId !== undefined && input.entityId !== null ? String(input.entityId) : null,
      outcome: input.outcome || 'success',
      reasonCode: input.reasonCode ?? null,
      requestId: input.requestId ?? null,
      description: input.description,
      metadata: this.sanitizeMetadata(input.metadata),
    });
    return r.save(entry);
  }

  async search(params: {
    actor?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    outcome?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(Math.max(1, params.limit || 25), 100);
    const offset = (page - 1) * limit;

    const qb = this.repo
      .createQueryBuilder('log')
      .orderBy('log.createdAt', 'DESC')
      .addOrderBy('log.id', 'DESC')
      .skip(offset)
      .take(limit);

    if (params.actor) {
      qb.andWhere('LOWER(log.userName) LIKE :actor', {
        actor: `%${params.actor.trim().toLowerCase()}%`,
      });
    }
    if (params.action) {
      qb.andWhere('LOWER(log.action) LIKE :action', {
        action: `%${params.action.trim().toLowerCase()}%`,
      });
    }
    if (params.entityType) {
      qb.andWhere('log.entityType = :entityType', {
        entityType: params.entityType.trim(),
      });
    }
    if (params.entityId) {
      qb.andWhere('log.entityId = :entityId', {
        entityId: params.entityId.trim(),
      });
    }
    if (params.outcome) {
      qb.andWhere('log.outcome = :outcome', {
        outcome: params.outcome.trim(),
      });
    }
    if (params.from) {
      // Business timezone Asia/Phnom_Penh (+07:00)
      const fromStr = params.from.length === 10 ? `${params.from}T00:00:00+07:00` : params.from;
      qb.andWhere('log.createdAt >= :from', { from: new Date(fromStr) });
    }
    if (params.to) {
      const toStr = params.to.length === 10 ? `${params.to}T23:59:59.999+07:00` : params.to;
      qb.andWhere('log.createdAt <= :to', { to: new Date(toStr) });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items: items.map((l) => this.mapLog(l)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getById(id: number) {
    const l = await this.repo.findOne({ where: { id } });
    if (!l) throw new NotFoundException('Activity log not found');
    return this.mapLog(l);
  }

  private mapLog(l: ActivityLog) {
    return {
      id: l.id,
      event_id: l.eventId,
      actor_id: l.actorId,
      user_name: l.userName,
      actor_role: l.actorRole,
      action: l.action,
      entity_type: l.entityType,
      entity_id: l.entityId,
      outcome: l.outcome || 'success',
      reason_code: l.reasonCode,
      request_id: l.requestId,
      description: l.description,
      metadata: l.metadata,
      created_at: l.createdAt.toISOString(),
    };
  }
}

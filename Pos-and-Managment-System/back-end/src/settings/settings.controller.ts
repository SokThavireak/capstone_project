import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';
import Decimal from 'decimal.js';
import { StoreSetting } from './entities/store-setting.entity';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';

export class UpdateExchangeRateDto {
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(100000)
  exchange_rate: number;
}

@Controller('settings')
@UseGuards(SessionGuard, RolesGuard)
export class SettingsController {
  constructor(
    @InjectRepository(StoreSetting)
    private readonly repo: Repository<StoreSetting>,
    private readonly auditService: AuditService,
  ) {}

  @Get('exchange-rate')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  async getExchangeRate() {
    const row = await this.repo.findOne({ where: { key: 'exchange_rate' } });
    const rate = row ? Number(row.value) : Number(process.env.DEFAULT_EXCHANGE_RATE || 4050);
    return {
      exchange_rate: Number.isFinite(rate) && rate > 0 ? rate : 4050,
      updated_at: row?.updatedAt?.toISOString() || null,
    };
  }

  @Put('exchange-rate')
  @Roles('ADMIN')
  async updateExchangeRate(
    @Body() dto: UpdateExchangeRateDto,
    @CurrentUser() actor: User,
  ) {
    const normalized = new Decimal(dto.exchange_rate);
    if (!normalized.isFinite() || normalized.lte(0)) {
      throw new BadRequestException('Invalid exchange rate');
    }
    const existing = await this.repo.findOne({ where: { key: 'exchange_rate' } });
    const previousRate = existing ? Number(existing.value) : 4050;
    const saved = await this.repo.save(
      this.repo.create({
        key: 'exchange_rate',
        value: normalized.toFixed(4).replace(/\.?0+$/, ''),
        updatedBy: actor.id,
      }),
    );

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      actorRole: actor.group?.code || null,
      action: 'EXCHANGE_RATE_UPDATED',
      entityType: 'store_setting',
      entityId: 'exchange_rate',
      description: `Updated store exchange rate from ${previousRate} to ${saved.value} KHR/USD`,
      metadata: {
        previous_rate: previousRate,
        new_rate: Number(saved.value),
      },
    });

    return {
      exchange_rate: Number(saved.value),
      updated_at: saved.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }
}

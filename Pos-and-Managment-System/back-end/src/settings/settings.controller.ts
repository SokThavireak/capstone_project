import {
  Controller,
  ForbiddenException,
  Get,
  Put,
  UseGuards,
} from '@nestjs/common';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

export const FIXED_EXCHANGE_RATE = 4100;

@Controller('settings')
@UseGuards(SessionGuard, RolesGuard)
export class SettingsController {
  @Get('exchange-rate')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  async getExchangeRate() {
    return {
      exchange_rate: FIXED_EXCHANGE_RATE,
      fixed: true,
    };
  }

  @Put('exchange-rate')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  async updateExchangeRate() {
    throw new ForbiddenException(
      'Exchange rate is permanently fixed at 1 USD = 4,100 KHR and cannot be modified.',
    );
  }
}

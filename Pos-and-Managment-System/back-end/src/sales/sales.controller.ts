import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import {
  CreateReturnDto,
  CreateSaleDto,
  UpdateFulfillmentDto,
} from './dto/sales.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('sales')
@UseGuards(SessionGuard, RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Roles('ADMIN', 'CASHIER')
  createSale(
    @Body() dto: CreateSaleDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.createSale(dto, actor, idempotencyKey);
  }

  @Get()
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listSales(
    @CurrentUser() actor: User,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.salesService.listSales({ search, status, from, to }, actor);
  }

  @Get('lookup/:ref')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  lookupSale(@Param('ref') ref: string, @CurrentUser() actor: User) {
    return this.salesService.lookupSale(ref, actor);
  }

  @Get(':id')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getSale(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: User) {
    return this.salesService.getSale(id, actor);
  }

  @Patch(':id/fulfillment')
  @Roles('ADMIN', 'CASHIER')
  updateFulfillment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFulfillmentDto,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.updateFulfillment(id, dto, actor);
  }

  @Post(':id/returns')
  @Roles('ADMIN', 'CASHIER')
  createReturn(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReturnDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.createReturn(id, dto, actor, idempotencyKey);
  }

  @Post(':id/print-request')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  recordPrintRequest(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.recordPrintRequest(id, actor);
  }
}

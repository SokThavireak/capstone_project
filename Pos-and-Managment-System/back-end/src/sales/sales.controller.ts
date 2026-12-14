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
  CreateExchangeDto,
  CreateReturnDto,
  CreateSaleDto,
  RejectRefundDto,
  UpdateFulfillmentDto,
} from './dto/sales.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller()
@UseGuards(SessionGuard, RolesGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('sales')
  @Roles('ADMIN', 'CASHIER')
  createSale(
    @Body() dto: CreateSaleDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.createSale(dto, actor, idempotencyKey);
  }

  @Get('sales')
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

  @Get('sales/lookup/:ref')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  lookupSale(@Param('ref') ref: string, @CurrentUser() actor: User) {
    return this.salesService.lookupSale(ref, actor);
  }

  @Get('sales/:id')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getSale(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: User) {
    return this.salesService.getSale(id, actor);
  }

  @Patch('sales/:id/fulfillment')
  @Roles('ADMIN', 'CASHIER')
  updateFulfillment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFulfillmentDto,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.updateFulfillment(id, dto, actor);
  }

  @Post('sales/:id/exchange')
  @Roles('ADMIN', 'CASHIER')
  createExchange(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateExchangeDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.createExchange(id, dto, actor, idempotencyKey);
  }

  @Post('sales/:id/returns')
  @Roles('ADMIN', 'CASHIER')
  createReturn(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReturnDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.createReturn(id, dto, actor, idempotencyKey);
  }

  @Post('sales/:id/refund-requests')
  @Roles('ADMIN', 'CASHIER')
  requestRefund(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReturnDto,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.requestRefund(id, dto, actor, idempotencyKey);
  }

  @Get('sales/:id/refund-requests')
  @Roles('ADMIN', 'CASHIER')
  listRefundRequests(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.listRefundRequests(id, actor);
  }

  @Post('refund-requests/:reqId/approve')
  @Roles('ADMIN')
  approveRefundRequest(
    @Param('reqId', ParseIntPipe) reqId: number,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.approveRefundRequest(reqId, actor);
  }

  @Post('refund-requests/:reqId/reject')
  @Roles('ADMIN')
  rejectRefundRequest(
    @Param('reqId', ParseIntPipe) reqId: number,
    @Body() dto: RejectRefundDto,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.rejectRefundRequest(reqId, dto, actor);
  }

  @Post('refund-requests/:reqId/execute')
  @Roles('ADMIN', 'CASHIER')
  executeRefundRequest(
    @Param('reqId', ParseIntPipe) reqId: number,
    @CurrentUser() actor: User,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.salesService.executeRefundRequest(reqId, actor, idempotencyKey);
  }

  @Post('sales/:id/print-request')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  recordPrintRequest(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.salesService.recordPrintRequest(id, actor);
  }
}

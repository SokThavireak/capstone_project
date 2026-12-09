import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('reports')
@UseGuards(SessionGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  async dashboard(
    @CurrentUser() actor: User,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const cashierId = actor.group?.code === 'CASHIER' ? actor.id : undefined;
    const summary = await this.reportsService.getDashboard(from, to, cashierId);
    if (actor.group?.code === 'CASHIER') {
      const {
        cost: _cost,
        margin: _margin,
        margin_percentage: _marginPct,
        ...cashierSummary
      } = summary;
      return cashierSummary;
    }
    return summary;
  }

  @Post('export/:type')
  @Roles('ADMIN', 'AUDITOR')
  createExport(
    @Param('type') type: 'sales' | 'inventory' | 'adjustments',
    @CurrentUser() actor: User,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.generateCsvExport(type, actor, from, to);
  }

  @Get('exports')
  @Roles('ADMIN', 'AUDITOR')
  listExports() {
    return this.reportsService.listExports();
  }

  @Get('exports/:id/download')
  @Roles('ADMIN', 'AUDITOR')
  async downloadExport(
    @Param('id', ParseIntPipe) id: number,
    @Res() res: Response,
  ) {
    const exp = await this.reportsService.downloadExport(id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${exp.filename}"`,
    );
    res.send(exp.csvContent);
  }
}

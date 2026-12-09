import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sale } from '../sales/entities/sale.entity';
import { SaleReturn } from '../sales/entities/sale-return.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { ReportExport } from './entities/report-export.entity';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Sale,
      SaleReturn,
      Product,
      StockMovement,
      ReportExport,
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}

import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CatalogService } from './catalog.service';
import {
  ImportProductsDto,
  UpsertCategoryDto,
  UpsertColorDto,
  UpsertProductDto,
  UpsertUnitDto,
} from './dto/catalog.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller()
@UseGuards(SessionGuard, RolesGuard)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // Units
  @Get('units')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listUnits() {
    return this.catalogService.listUnits();
  }

  @Post('units')
  @Roles('ADMIN', 'AUDITOR')
  createUnit(@Body() dto: UpsertUnitDto, @CurrentUser() actor: User) {
    return this.catalogService.createUnit(dto, actor);
  }

  @Put('units/:id')
  @Roles('ADMIN', 'AUDITOR')
  updateUnit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertUnitDto,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.updateUnit(id, dto, actor);
  }

  @Delete('units/:id')
  @Roles('ADMIN', 'AUDITOR')
  deleteUnit(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.deleteUnit(id, actor);
  }

  // Categories
  @Get('categories')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listCategories() {
    return this.catalogService.listCategories();
  }

  @Post('categories')
  @Roles('ADMIN', 'AUDITOR')
  createCategory(@Body() dto: UpsertCategoryDto, @CurrentUser() actor: User) {
    return this.catalogService.createCategory(dto, actor);
  }

  @Put('categories/:id')
  @Roles('ADMIN', 'AUDITOR')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertCategoryDto,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.updateCategory(id, dto, actor);
  }

  @Delete('categories/:id')
  @Roles('ADMIN', 'AUDITOR')
  deleteCategory(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.deleteCategory(id, actor);
  }

  // Colors
  @Get('colors')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listColors() {
    return this.catalogService.listColors();
  }

  @Post('colors')
  @Roles('ADMIN', 'AUDITOR')
  createColor(@Body() dto: UpsertColorDto, @CurrentUser() actor: User) {
    return this.catalogService.createColor(dto, actor);
  }

  @Put('colors/:id')
  @Roles('ADMIN', 'AUDITOR')
  updateColor(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertColorDto,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.updateColor(id, dto, actor);
  }

  @Delete('colors/:id')
  @Roles('ADMIN', 'AUDITOR')
  deleteColor(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.deleteColor(id, actor);
  }

  // Products
  @Get('products')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  listProducts(
    @CurrentUser() actor: User,
    @Query('search') search?: string,
    @Query('sku') sku?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.catalogService.listProducts(
      search,
      sku,
      includeInactive === 'true',
      actor.group?.code === 'CASHIER',
    );
  }

  @Get('products/import/template')
  @Roles('ADMIN', 'AUDITOR')
  @Header('Content-Type', 'text/csv')
  getImportTemplate() {
    return this.catalogService.getImportTemplate();
  }

  @Post('products/import/preview')
  @Roles('ADMIN', 'AUDITOR')
  previewImport(@Body() dto: ImportProductsDto) {
    return this.catalogService.previewImport(dto.csv);
  }

  @Post('products/import/apply')
  @Roles('ADMIN', 'AUDITOR')
  applyImport(@Body() dto: ImportProductsDto, @CurrentUser() actor: User) {
    return this.catalogService.applyImport(dto.csv, actor);
  }

  @Get('products/:id')
  @Roles('ADMIN', 'CASHIER', 'AUDITOR')
  getProduct(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: User) {
    return this.catalogService.getProduct(id, actor.group?.code === 'CASHIER');
  }

  @Post('products')
  @Roles('ADMIN', 'AUDITOR')
  createProduct(@Body() dto: UpsertProductDto, @CurrentUser() actor: User) {
    return this.catalogService.createProduct(dto, actor);
  }

  @Put('products/:id')
  @Roles('ADMIN', 'AUDITOR')
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpsertProductDto,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.updateProduct(id, dto, actor);
  }

  @Delete('products/:id')
  @Roles('ADMIN', 'AUDITOR')
  deleteProduct(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.catalogService.deleteProduct(id, actor);
  }
}

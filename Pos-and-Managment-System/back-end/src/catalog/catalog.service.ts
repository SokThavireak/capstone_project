import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { parse } from 'csv-parse/sync';
import Decimal from 'decimal.js';
import { Unit } from './entities/unit.entity';
import { Category } from './entities/category.entity';
import { Color } from './entities/color.entity';
import { Product } from './entities/product.entity';
import {
  UpsertCategoryDto,
  UpsertColorDto,
  UpsertProductDto,
  UpsertUnitDto,
} from './dto/catalog.dto';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';

type ImportProduct = Pick<Product, 'code' | 'name' | 'price'> &
  Partial<Pick<Product, 'cost' | 'unit' | 'stock' | 'alertQuantity' | 'isService'>>;

interface ImportRow {
  row: number;
  product: ImportProduct;
  errors: string[];
}

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Unit) private readonly unitRepo: Repository<Unit>,
    @InjectRepository(Category) private readonly catRepo: Repository<Category>,
    @InjectRepository(Color) private readonly colorRepo: Repository<Color>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    private readonly auditService: AuditService,
  ) {}

  // --- Units ---
  async listUnits() {
    const rows = await this.unitRepo.find({
      where: { isActive: true },
      order: { id: 'ASC' },
    });
    return rows.map((u) => ({
      id: u.id,
      name: u.name,
      code: u.code,
      base_unit: u.baseUnitId,
      conversion_factor: Number(u.conversionFactor),
    }));
  }

  async createUnit(dto: UpsertUnitDto, actor: User) {
    const dup = await this.unitRepo.findOne({ where: { code: dto.code.trim() } });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate unit code',
        errors: { code: ['Unit code already exists'] },
      });
    }
    if (dto.base_unit) {
      const base = await this.unitRepo.findOne({ where: { id: dto.base_unit } });
      if (!base) {
        throw new BadRequestException({
          message: 'Invalid base_unit',
          errors: { base_unit: ['Base unit does not exist'] },
        });
      }
    }
    const saved = await this.unitRepo.save(
      this.unitRepo.create({
        name: dto.name.trim(),
        code: dto.code.trim(),
        baseUnitId: dto.base_unit ?? null,
        conversionFactor: new Decimal(dto.conversion_factor ?? 1).toFixed(4),
      }),
    );
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'UNIT_CREATED',
      description: `Created unit ${saved.name} (${saved.code})`,
    });
    return {
      id: saved.id,
      name: saved.name,
      code: saved.code,
      base_unit: saved.baseUnitId,
      conversion_factor: Number(saved.conversionFactor),
    };
  }

  async updateUnit(id: number, dto: UpsertUnitDto, actor: User) {
    const unit = await this.unitRepo.findOne({ where: { id, isActive: true } });
    if (!unit) throw new NotFoundException('Unit not found');
    const dup = await this.unitRepo.findOne({
      where: { code: dto.code.trim(), id: Not(id) },
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate unit code',
        errors: { code: ['Unit code already exists'] },
      });
    }
    unit.name = dto.name.trim();
    unit.code = dto.code.trim();
    unit.baseUnitId = dto.base_unit ?? null;
    if (dto.conversion_factor !== undefined) {
      unit.conversionFactor = new Decimal(dto.conversion_factor).toFixed(4);
    }
    const saved = await this.unitRepo.save(unit);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'UNIT_UPDATED',
      description: `Updated unit ${saved.name} (${saved.code})`,
    });
    return {
      id: saved.id,
      name: saved.name,
      code: saved.code,
      base_unit: saved.baseUnitId,
      conversion_factor: Number(saved.conversionFactor),
    };
  }

  async deleteUnit(id: number, actor: User) {
    const unit = await this.unitRepo.findOne({ where: { id } });
    if (!unit) throw new NotFoundException('Unit not found');
    unit.isActive = false;
    await this.unitRepo.save(unit);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'UNIT_RETIRED',
      description: `Retired unit ${unit.name} (${unit.code})`,
    });
    return { success: true };
  }

  // --- Categories ---
  async listCategories() {
    const rows = await this.catRepo.find({
      where: { isActive: true },
      order: { id: 'ASC' },
    });
    return rows.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      status: c.status,
      parent_id: c.parentId,
    }));
  }

  async createCategory(dto: UpsertCategoryDto, actor: User) {
    const dup = await this.catRepo.findOne({ where: { code: dto.code.trim() } });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate category code',
        errors: { code: ['Category code already exists'] },
      });
    }
    const saved = await this.catRepo.save(
      this.catRepo.create({
        code: dto.code.trim(),
        name: dto.name.trim(),
        status: dto.status || 'Active',
        parentId: dto.parent_id ?? null,
      }),
    );
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'CATEGORY_CREATED',
      description: `Created category ${saved.name} (${saved.code})`,
    });
    return {
      id: saved.id,
      code: saved.code,
      name: saved.name,
      status: saved.status,
      parent_id: saved.parentId,
    };
  }

  async updateCategory(id: number, dto: UpsertCategoryDto, actor: User) {
    const cat = await this.catRepo.findOne({ where: { id, isActive: true } });
    if (!cat) throw new NotFoundException('Category not found');
    const dup = await this.catRepo.findOne({
      where: { code: dto.code.trim(), id: Not(id) },
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate category code',
        errors: { code: ['Category code already exists'] },
      });
    }
    cat.code = dto.code.trim();
    cat.name = dto.name.trim();
    if (dto.status !== undefined) cat.status = dto.status;
    cat.parentId = dto.parent_id ?? null;
    const saved = await this.catRepo.save(cat);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'CATEGORY_UPDATED',
      description: `Updated category ${saved.name} (${saved.code})`,
    });
    return {
      id: saved.id,
      code: saved.code,
      name: saved.name,
      status: saved.status,
      parent_id: saved.parentId,
    };
  }

  async deleteCategory(id: number, actor: User) {
    const cat = await this.catRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    cat.isActive = false;
    await this.catRepo.save(cat);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'CATEGORY_RETIRED',
      description: `Retired category ${cat.name} (${cat.code})`,
    });
    return { success: true };
  }

  // --- Colors ---
  async listColors() {
    const rows = await this.colorRepo.find({
      where: { isActive: true },
      order: { id: 'ASC' },
    });
    return rows.map((c) => ({ id: c.id, name: c.name, code: c.code }));
  }

  async createColor(dto: UpsertColorDto, actor: User) {
    const dup = await this.colorRepo.findOne({ where: { code: dto.code.trim() } });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate color code',
        errors: { code: ['Color code already exists'] },
      });
    }
    const saved = await this.colorRepo.save(
      this.colorRepo.create({
        name: dto.name.trim(),
        code: dto.code.trim(),
      }),
    );
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'COLOR_CREATED',
      description: `Created color ${saved.name} (${saved.code})`,
    });
    return { id: saved.id, name: saved.name, code: saved.code };
  }

  async updateColor(id: number, dto: UpsertColorDto, actor: User) {
    const color = await this.colorRepo.findOne({ where: { id, isActive: true } });
    if (!color) throw new NotFoundException('Color not found');
    const dup = await this.colorRepo.findOne({
      where: { code: dto.code.trim(), id: Not(id) },
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate color code',
        errors: { code: ['Color code already exists'] },
      });
    }
    color.name = dto.name.trim();
    color.code = dto.code.trim();
    const saved = await this.colorRepo.save(color);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'COLOR_UPDATED',
      description: `Updated color ${saved.name} (${saved.code})`,
    });
    return { id: saved.id, name: saved.name, code: saved.code };
  }

  async deleteColor(id: number, actor: User) {
    const color = await this.colorRepo.findOne({ where: { id } });
    if (!color) throw new NotFoundException('Color not found');
    color.isActive = false;
    await this.colorRepo.save(color);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'COLOR_RETIRED',
      description: `Retired color ${color.name} (${color.code})`,
    });
    return { success: true };
  }

  // --- Products ---
  async listProducts(search?: string, sku?: string, includeInactive = false, hideCost = false) {
    const qb = this.productRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'category')
      .leftJoinAndSelect('p.color', 'color')
      .orderBy('p.id', 'ASC');

    if (!includeInactive) {
      qb.andWhere('p.isActive = true');
    }
    if (sku) {
      qb.andWhere('LOWER(p.code) = :sku', { sku: sku.trim().toLowerCase() });
    } else if (search) {
      const q = `%${search.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(p.name) LIKE :q OR LOWER(p.code) LIKE :q)', { q });
    }

    const rows = await qb.getMany();
    return rows.map((p) => this.mapProduct(p, hideCost));
  }

  async getProduct(id: number, hideCost = false) {
    const p = await this.productRepo.findOne({
      where: { id },
      relations: ['category', 'color'],
    });
    if (!p) throw new NotFoundException('Product not found');
    return this.mapProduct(p, hideCost);
  }

  async createProduct(dto: UpsertProductDto, actor: User) {
    const dup = await this.productRepo.findOne({
      where: { code: dto.code.trim() },
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate product SKU',
        errors: { code: ['Product SKU already exists'] },
      });
    }
    await this.validateProductRelations(dto);

    const saved = await this.productRepo.save(
      this.productRepo.create({
        code: dto.code.trim(),
        name: dto.name.trim(),
        price: new Decimal(dto.price).toFixed(4),
        cost: new Decimal(dto.cost ?? 0).toFixed(4),
        unit: dto.unit?.trim() || 'm',
        purchaseUnitId: dto.purchase_unit ?? null,
        saleUnitId: dto.sale_unit ?? null,
        categoryId: dto.category_id ?? null,
        colorId: dto.color_id ?? null,
        image: dto.image || '',
        isPinned: Boolean(dto.isPinned),
        isService: dto.is_service === 1,
        stock: new Decimal(dto.stock ?? 0).toFixed(4),
        alertQuantity: new Decimal(dto.alert_quantity ?? 0).toFixed(4),
        barcodeTypeId: dto.barcode_type_id ?? null,
        isActive: true,
      }),
    );

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'PRODUCT_CREATED',
      description: `Created product ${saved.name} (${saved.code})`,
    });

    return this.getProduct(saved.id);
  }

  async updateProduct(id: number, dto: UpsertProductDto, actor: User) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');

    const dup = await this.productRepo.findOne({
      where: { code: dto.code.trim(), id: Not(id) },
    });
    if (dup) {
      throw new ConflictException({
        message: 'Duplicate product SKU',
        errors: { code: ['Product SKU already exists'] },
      });
    }
    await this.validateProductRelations(dto);

    const changes: Partial<Product> = {
      code: dto.code.trim(),
      name: dto.name.trim(),
      price: new Decimal(dto.price).toFixed(4),
      purchaseUnitId: dto.purchase_unit ?? null,
      saleUnitId: dto.sale_unit ?? null,
      categoryId: dto.category_id ?? null,
      colorId: dto.color_id ?? null,
      barcodeTypeId: dto.barcode_type_id ?? null,
    };
    if (dto.cost !== undefined) changes.cost = new Decimal(dto.cost).toFixed(4);
    if (dto.unit !== undefined) changes.unit = dto.unit.trim();
    if (dto.image !== undefined) changes.image = dto.image;
    if (dto.isPinned !== undefined) changes.isPinned = Boolean(dto.isPinned);
    if (dto.is_service !== undefined) changes.isService = dto.is_service === 1;
    if (dto.alert_quantity !== undefined) {
      changes.alertQuantity = new Decimal(dto.alert_quantity).toFixed(4);
    }

    // Use a column-level update so a concurrent sale or adjustment keeps its stock change.
    await this.productRepo.update(id, changes);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'PRODUCT_UPDATED',
      description: `Updated product ${changes.name} (${changes.code})`,
    });
    return this.getProduct(id);
  }

  async deleteProduct(id: number, actor: User) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    await this.productRepo.update(id, { isActive: false });
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'PRODUCT_RETIRED',
      description: `Retired product ${product.name} (${product.code})`,
    });
    return { success: true };
  }

  getImportTemplate(): string {
    return [
      'code,name,price,cost,unit,stock,alert_quantity,is_service',
      'PK-101,Golden Pidan Silk,45.00,25.00,m,45.5,10,0',
      'SRV-101,Bespoke Tailoring,25.00,10.00,pcs,0,0,1',
    ].join('\n');
  }

  async previewImport(csv: string) {
    const rows = this.parseImport(csv);
    const products = await this.productRepo.find({
      where: { code: In(rows.map(({ product }) => product.code)) },
      loadEagerRelations: false,
    });
    return this.buildImportPreview(rows, new Map(products.map((p) => [p.code, p])));
  }

  async applyImport(csv: string, actor: User) {
    const rows = this.parseImport(csv);
    return this.productRepo.manager.transaction(async (manager) => {
      const repo = manager.getRepository(Product);
      const products = await repo
        .createQueryBuilder('product')
        .where('product.code = ANY(:codes)', {
          codes: rows.map(({ product }) => product.code),
        })
        .orderBy('product.id', 'ASC')
        .setLock('pessimistic_write')
        .getMany();
      const existing = new Map(products.map((product) => [product.code, product]));
      const preview = this.buildImportPreview(rows, existing);
      if (preview.invalidRows > 0) {
        throw new BadRequestException({
          message: 'Import contains validation errors',
          preview,
        });
      }

      let created = 0;
      let updated = 0;
      // Keep a stable order for inserts that may overlap with another import.
      const byCode = new Map(rows.map(({ product }) => [product.code, product]));
      for (const code of [...byCode.keys()].sort()) {
        const { stock, ...fields } = byCode.get(code)!;
        const changes = { ...fields, isActive: true };
        const current = existing.get(code);
        if (current) {
          await repo.update(current.id, changes);
          updated++;
        } else {
          await repo.insert({ ...changes, stock });
          created++;
        }
      }

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          action: 'PRODUCTS_IMPORTED',
          description: `Imported products via CSV (${created} created, ${updated} updated)`,
        },
        manager,
      );

      return { created, updated, total: rows.length };
    });
  }

  private parseImport(csv: string): ImportRow[] {
    if (csv.includes('\0')) {
      throw new BadRequestException('CSV contains an invalid null character');
    }

    let records: string[][];
    try {
      records = parse(csv, {
        bom: true,
        trim: true,
        skip_empty_lines: true,
        relax_column_count: true,
      });
    } catch {
      throw new BadRequestException('CSV is malformed');
    }

    if (records.length < 2) {
      throw new BadRequestException('CSV must contain a header row and at least one data row');
    }

    const headers = records[0].map((cell) => cell.trim().toLowerCase());
    if (new Set(headers).size !== headers.length) {
      throw new BadRequestException('CSV contains duplicate column names');
    }
    for (const column of ['code', 'name', 'price']) {
      if (!headers.includes(column)) {
        throw new BadRequestException(`Missing required column: ${column}`);
      }
    }

    const seenCodes = new Set<string>();
    return records.slice(1).map((cells, index) => {
      const record = Object.fromEntries(
        headers.map((header, column) => [header, cells[column]?.trim() ?? '']),
      );
      const errors: string[] = [];
      if (cells.length !== headers.length) {
        errors.push(`Expected ${headers.length} columns, found ${cells.length}`);
      }
      if (!record.code) errors.push('SKU (code) is required');
      if (seenCodes.has(record.code)) errors.push('Duplicate SKU in CSV');
      if (record.code) seenCodes.add(record.code);
      if (!record.name) errors.push('Name is required');

      const parseDecimal = (field: string, label: string, max: string) => {
        const raw = record[field];
        if (!raw && field !== 'price') return undefined;
        if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) {
          const value = new Decimal(raw);
          const rounded = value.toDecimalPlaces(4);
          if (value.gte(0) && rounded.lt(max)) return rounded.toFixed(4);
        }
        errors.push(`${label} must be a number between 0 and ${new Decimal(max).minus('0.0001')}`);
        return undefined;
      };
      const isService = record.is_service;
      if (isService && isService !== '0' && isService !== '1') {
        errors.push('Is service must be 0 or 1');
      }

      return {
        row: index + 2,
        errors,
        product: {
          code: record.code,
          name: record.name,
          price: parseDecimal('price', 'Price', '100000000') ?? '0',
          cost: parseDecimal('cost', 'Cost', '100000000'),
          unit: record.unit || undefined,
          stock: parseDecimal('stock', 'Stock', '10000000000'),
          alertQuantity: parseDecimal('alert_quantity', 'Alert quantity', '10000000000'),
          isService: isService ? isService === '1' : undefined,
        },
      };
    });
  }

  private buildImportPreview(rows: ImportRow[], existing: Map<string, Product>) {
    const previewRows = rows.map(({ row, product, errors }) => {
      const current = existing.get(product.code);
      return {
        row,
        code: product.code,
        name: product.name,
        price: Number(product.price),
        cost: Number(product.cost ?? current?.cost ?? 0),
        unit: product.unit ?? current?.unit ?? 'm',
        stock: Number(current ? current.stock : product.stock ?? 0),
        alert_quantity: Number(product.alertQuantity ?? current?.alertQuantity ?? 0),
        is_service: (product.isService ?? current?.isService) ? 1 : 0,
        action: current ? 'update' : 'create',
        errors,
      };
    });
    const invalidRows = previewRows.filter((row) => row.errors.length > 0).length;
    return {
      totalRows: previewRows.length,
      validRows: previewRows.length - invalidRows,
      invalidRows,
      rows: previewRows,
    };
  }

  private async validateProductRelations(dto: UpsertProductDto) {
    const errors: Record<string, string[]> = {};
    if (dto.category_id) {
      const cat = await this.catRepo.findOne({ where: { id: dto.category_id } });
      if (!cat) errors.category_id = ['Category does not exist'];
    }
    if (dto.color_id) {
      const color = await this.colorRepo.findOne({ where: { id: dto.color_id } });
      if (!color) errors.color_id = ['Color does not exist'];
    }
    if (dto.purchase_unit) {
      const u = await this.unitRepo.findOne({ where: { id: dto.purchase_unit } });
      if (!u) errors.purchase_unit = ['Purchase unit does not exist'];
    }
    if (dto.sale_unit) {
      const u = await this.unitRepo.findOne({ where: { id: dto.sale_unit } });
      if (!u) errors.sale_unit = ['Sale unit does not exist'];
    }
    if (Object.keys(errors).length > 0) {
      throw new BadRequestException({ message: 'Validation failed', errors });
    }
  }

  private mapProduct(p: Product, hideCost = false) {
    const mapped: Record<string, any> = {
      id: p.id,
      code: p.code,
      name: p.name,
      price: Number(p.price),
      unit: p.unit,
      purchase_unit: p.purchaseUnitId,
      sale_unit: p.saleUnitId,
      category_id: p.categoryId,
      color_id: p.colorId,
      colorName: p.color?.name || 'Standard',
      colorCode: p.color?.code || '#2C282C',
      image: p.image || '',
      isPinned: p.isPinned,
      is_service: p.isService ? 1 : 0,
      stock: Number(p.stock),
      alert_quantity: Number(p.alertQuantity),
      barcode_type_id: p.barcodeTypeId,
      is_active: p.isActive,
    };
    if (!hideCost) {
      mapped.cost = Number(p.cost);
    }
    return mapped;
  }
}

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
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
  async listProducts(search?: string, sku?: string, includeInactive = false) {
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
    return rows.map((p) => this.mapProduct(p));
  }

  async getProduct(id: number) {
    const p = await this.productRepo.findOne({
      where: { id },
      relations: ['category', 'color'],
    });
    if (!p) throw new NotFoundException('Product not found');
    return this.mapProduct(p);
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

    product.code = dto.code.trim();
    product.name = dto.name.trim();
    product.price = new Decimal(dto.price).toFixed(4);
    if (dto.cost !== undefined) product.cost = new Decimal(dto.cost).toFixed(4);
    if (dto.unit !== undefined) product.unit = dto.unit.trim();
    product.purchaseUnitId = dto.purchase_unit ?? null;
    product.saleUnitId = dto.sale_unit ?? null;
    product.categoryId = dto.category_id ?? null;
    product.colorId = dto.color_id ?? null;
    if (dto.image !== undefined) product.image = dto.image;
    if (dto.isPinned !== undefined) product.isPinned = Boolean(dto.isPinned);
    if (dto.is_service !== undefined) product.isService = dto.is_service === 1;
    if (dto.stock !== undefined) product.stock = new Decimal(dto.stock).toFixed(4);
    if (dto.alert_quantity !== undefined) {
      product.alertQuantity = new Decimal(dto.alert_quantity).toFixed(4);
    }
    product.barcodeTypeId = dto.barcode_type_id ?? null;

    await this.productRepo.save(product);
    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'PRODUCT_UPDATED',
      description: `Updated product ${product.name} (${product.code})`,
    });
    return this.getProduct(id);
  }

  async deleteProduct(id: number, actor: User) {
    const product = await this.productRepo.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    product.isActive = false;
    await this.productRepo.save(product);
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
    const lines = csv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new BadRequestException('CSV must contain a header row and at least one data row');
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const required = ['code', 'name', 'price'];
    for (const r of required) {
      if (!headers.includes(r)) {
        throw new BadRequestException(`Missing required column: ${r}`);
      }
    }

    const rows: Array<{
      row: number;
      code: string;
      name: string;
      price: number;
      cost: number;
      unit: string;
      stock: number;
      alert_quantity: number;
      is_service: number;
      action: 'create' | 'update';
      errors: string[];
    }> = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const record: Record<string, string> = {};
      headers.forEach((h, idx) => {
        record[h] = cols[idx] ?? '';
      });

      const errors: string[] = [];
      const code = record.code || '';
      const name = record.name || '';
      const price = Number(record.price);
      const cost = record.cost ? Number(record.cost) : 0;
      const stock = record.stock ? Number(record.stock) : 0;
      const alertQty = record.alert_quantity ? Number(record.alert_quantity) : 0;
      const isService = record.is_service === '1' ? 1 : 0;
      const unit = record.unit || 'm';

      if (!code) errors.push('SKU (code) is required');
      if (!name) errors.push('Name is required');
      if (Number.isNaN(price) || price < 0) errors.push('Price must be >= 0');
      if (Number.isNaN(cost) || cost < 0) errors.push('Cost must be >= 0');
      if (Number.isNaN(stock) || stock < 0) errors.push('Stock must be >= 0');

      const existing = code
        ? await this.productRepo.findOne({ where: { code } })
        : null;

      rows.push({
        row: i + 1,
        code,
        name,
        price: Number.isNaN(price) ? 0 : price,
        cost: Number.isNaN(cost) ? 0 : cost,
        unit,
        stock: Number.isNaN(stock) ? 0 : stock,
        alert_quantity: Number.isNaN(alertQty) ? 0 : alertQty,
        is_service: isService,
        action: existing ? 'update' : 'create',
        errors,
      });
    }

    return {
      totalRows: rows.length,
      validRows: rows.filter((r) => r.errors.length === 0).length,
      invalidRows: rows.filter((r) => r.errors.length > 0).length,
      rows,
    };
  }

  async applyImport(csv: string, actor: User) {
    const preview = await this.previewImport(csv);
    if (preview.invalidRows > 0) {
      throw new BadRequestException({
        message: 'Import contains validation errors',
        preview,
      });
    }

    let created = 0;
    let updated = 0;
    for (const r of preview.rows) {
      const existing = await this.productRepo.findOne({ where: { code: r.code } });
      if (existing) {
        existing.name = r.name;
        existing.price = new Decimal(r.price).toFixed(4);
        existing.cost = new Decimal(r.cost).toFixed(4);
        existing.unit = r.unit;
        existing.stock = new Decimal(r.stock).toFixed(4);
        existing.alertQuantity = new Decimal(r.alert_quantity).toFixed(4);
        existing.isService = r.is_service === 1;
        existing.isActive = true;
        await this.productRepo.save(existing);
        updated++;
      } else {
        await this.productRepo.save(
          this.productRepo.create({
            code: r.code,
            name: r.name,
            price: new Decimal(r.price).toFixed(4),
            cost: new Decimal(r.cost).toFixed(4),
            unit: r.unit,
            stock: new Decimal(r.stock).toFixed(4),
            alertQuantity: new Decimal(r.alert_quantity).toFixed(4),
            isService: r.is_service === 1,
            isActive: true,
          }),
        );
        created++;
      }
    }

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      action: 'PRODUCTS_IMPORTED',
      description: `Imported products via CSV (${created} created, ${updated} updated)`,
    });

    return { created, updated, total: preview.rows.length };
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

  private mapProduct(p: Product) {
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      price: Number(p.price),
      cost: Number(p.cost),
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
  }
}

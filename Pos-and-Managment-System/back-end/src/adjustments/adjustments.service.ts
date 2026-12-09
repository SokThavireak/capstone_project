import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { StockMovement } from './entities/stock-movement.entity';
import { Product } from '../catalog/entities/product.entity';
import { CreateAdjustmentDto } from './dto/adjustments.dto';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';

const businessDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Phnom_Penh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

@Injectable()
export class AdjustmentsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    private readonly auditService: AuditService,
  ) {}

  async listAdjustments() {
    const rows = await this.movementRepo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.product', 'product')
      .where('m.movementType LIKE :prefix', { prefix: 'adjustment_%' })
      .orderBy('m.createdAt', 'DESC')
      .getMany();

    return rows.map((m) => this.mapMovement(m));
  }

  async getAdjustment(id: number) {
    const m = await this.movementRepo.findOne({
      where: { id },
      relations: ['product'],
    });
    if (!m) throw new NotFoundException('Adjustment not found');
    return this.mapMovement(m);
  }

  async createAdjustment(dto: CreateAdjustmentDto, actor: User) {
    const saved = await this.dataSource.transaction(async (manager) => {
      const product = await manager.findOne(Product, {
        where: { id: dto.product_id },
        loadEagerRelations: false,
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw new NotFoundException('Product not found');
      if (product.isService) {
        throw new BadRequestException('Cannot adjust stock for a service item');
      }

      const qty = new Decimal(dto.quantity);
      const signedQty = dto.type === 'addition' ? qty : qty.negated();
      const newStock = new Decimal(product.stock).plus(signedQty);

      if (newStock.isNegative()) {
        throw new BadRequestException(
          `Adjustment would make stock negative for ${product.name} (current: ${product.stock}, change: ${signedQty.toFixed(4)})`,
        );
      }
      if (newStock.gte('10000000000')) {
        throw new BadRequestException('Adjustment would exceed the supported stock quantity');
      }

      product.stock = newStock.toFixed(4);
      await manager.save(Product, product);

      const [{ next_val }] = await manager.query(
        "SELECT nextval('adjustment_reference_seq') AS next_val",
      );
      const referenceNo = `ADJ-${String(next_val).padStart(5, '0')}`;

      const movement = await manager.save(
        StockMovement,
        manager.create(StockMovement, {
          referenceNo,
          productId: product.id,
          unit: product.unit,
          quantity: signedQty.toFixed(4),
          movementType: `adjustment_${dto.type}`,
          reason: dto.note?.trim() || dto.type,
          actorId: actor.id,
          actorName: actor.name,
        }),
      );

      movement.product = product;

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          action: 'ADJUSTMENT',
          description: `Stock ${dto.type}: ${signedQty.gt(0) ? '+' : ''}${signedQty.toFixed(4)}${product.unit} ${product.name} (${referenceNo})`,
          metadata: { movementId: movement.id, referenceNo },
        },
        manager,
      );

      return movement;
    });

    return this.mapMovement(saved);
  }

  async reverseAdjustment(id: number, actor: User) {
    const reversal = await this.dataSource.transaction(async (manager) => {
      const orig = await manager.findOne(StockMovement, {
        where: { id },
        loadEagerRelations: false,
        lock: { mode: 'pessimistic_write' },
      });
      if (!orig) throw new NotFoundException('Adjustment not found');
      if (!orig.movementType.startsWith('adjustment_') || orig.movementType === 'adjustment_reversal') {
        throw new BadRequestException('Only stock adjustments can be reversed');
      }
      if (orig.isReversed) {
        throw new ConflictException('This adjustment has already been reversed');
      }

      const product = await manager.findOne(Product, {
        where: { id: orig.productId },
        loadEagerRelations: false,
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw new NotFoundException('Product not found');

      const reverseQty = new Decimal(orig.quantity).negated();
      const newStock = new Decimal(product.stock).plus(reverseQty);
      if (newStock.isNegative()) {
        throw new BadRequestException(
          `Reversing this adjustment would make stock negative for ${product.name}`,
        );
      }
      if (newStock.gte('10000000000')) {
        throw new BadRequestException('Reversal would exceed the supported stock quantity');
      }

      product.stock = newStock.toFixed(4);
      await manager.save(Product, product);

      orig.isReversed = true;
      await manager.save(StockMovement, orig);

      const revMovement = await manager.save(
        StockMovement,
        manager.create(StockMovement, {
          referenceNo: `REV-${orig.referenceNo}`,
          productId: product.id,
          unit: orig.unit,
          quantity: reverseQty.toFixed(4),
          movementType: 'adjustment_reversal',
          reason: `Reversal of ${orig.referenceNo}`,
          actorId: actor.id,
          actorName: actor.name,
          reversedMovementId: orig.id,
        }),
      );
      revMovement.product = product;

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          action: 'ADJUSTMENT_REVERSED',
          description: `Reversed adjustment ${orig.referenceNo} (${reverseQty.gt(0) ? '+' : ''}${reverseQty.toFixed(4)}${orig.unit} ${product.name})`,
          metadata: { originalId: orig.id, reversalId: revMovement.id },
        },
        manager,
      );

      return revMovement;
    });

    return this.mapMovement(reversal);
  }

  private mapMovement(m: StockMovement) {
    const type = m.movementType.replace('adjustment_', '');
    return {
      id: m.id,
      reference_no: m.referenceNo,
      date: businessDate.format(m.createdAt),
      created_at: m.createdAt.toISOString(),
      product_id: m.productId,
      product_name: m.product?.name || '',
      product_code: m.product?.code || '',
      type,
      movement_type: m.movementType,
      quantity: Math.abs(Number(m.quantity)),
      signed_quantity: Number(m.quantity),
      unit: m.unit,
      note: m.reason,
      created_by: m.actorName,
      is_reversed: m.isReversed,
      reversed_movement_id: m.reversedMovementId,
    };
  }
}

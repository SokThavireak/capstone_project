import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DataSource, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { Product } from '../catalog/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { AdjustmentsService } from './adjustments.service';
import { CreateAdjustmentDto } from './dto/adjustments.dto';
import { StockMovement } from './entities/stock-movement.entity';

describe('Stock adjustment records', () => {
  it('rejects quantities that cannot be stored at ledger precision', async () => {
    const dto = plainToInstance(CreateAdjustmentDto, {
      product_id: 1,
      type: 'addition',
      quantity: 0.00015,
    });
    expect(await validate(dto)).toMatchObject([{ property: 'quantity' }]);
  });

  it('keeps fractional adjustments, allocates distinct references, and reports the business date', async () => {
    const products = new Map([
      [1, { id: 1, name: 'Blue Silk', stock: '12.0000', unit: 'm' }],
      [2, { id: 2, name: 'Gold Silk', stock: '8.0000', unit: 'm' }],
    ]);
    let nextReference = 100;
    const manager = {
      findOne: async (_entity: typeof Product, { where }: { where: { id: number } }) =>
        products.get(where.id),
      save: async (entity: typeof Product | typeof StockMovement, record: any) =>
        entity === Product ? record : { ...record, createdAt: new Date('2024-12-08T17:05:00Z') },
      create: (_entity: typeof StockMovement, record: StockMovement) => record,
      query: async (query: string) => {
        expect(query).toContain('nextval');
        return [{ next_val: String(nextReference++) }];
      },
      createQueryBuilder: () => ({
        select() { return this; },
        async getRawOne() { return { maxId: 99 }; },
      }),
    };
    const service = new AdjustmentsService(
      { transaction: (run: (db: typeof manager) => unknown) => run(manager) } as unknown as DataSource,
      {} as Repository<StockMovement>,
      { log: jest.fn() } as unknown as AuditService,
    );
    const actor = { id: 2, name: 'Staff' } as User;

    const results = await Promise.all([
      service.createAdjustment({ product_id: 1, type: 'addition', quantity: 0.1255 }, actor),
      service.createAdjustment({ product_id: 2, type: 'loss', quantity: 0.0001 }, actor),
    ]);

    expect(results).toMatchObject([
      { reference_no: 'ADJ-00100', date: '2024-12-09', signed_quantity: 0.1255 },
      { reference_no: 'ADJ-00101', date: '2024-12-09', signed_quantity: -0.0001 },
    ]);
    expect(products.get(1)?.stock).toBe('12.1255');
    expect(products.get(2)?.stock).toBe('7.9999');
  });
});

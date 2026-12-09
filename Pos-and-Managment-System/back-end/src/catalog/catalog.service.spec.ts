import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { User } from '../users/entities/user.entity';
import { CatalogService } from './catalog.service';
import { Category } from './entities/category.entity';
import { Color } from './entities/color.entity';
import { Product } from './entities/product.entity';
import { Unit } from './entities/unit.entity';

describe('CatalogService stock protection', () => {
  it.each([undefined, 25])(
    'keeps stock changed after the product was read (request stock: %s)',
    async (stock) => {
      let stored = {
        id: 1,
        code: 'SILK-1',
        name: 'Silk',
        price: '20.0000',
        stock: '25.0000',
      } as Product;
      const productRepo = {
        findOne: jest.fn(async ({ where }) => {
          if (where.code) {
            // A checkout committed while the catalog edit was pending.
            stored = { ...stored, stock: '23.1250' };
            return null;
          }
          return { ...stored };
        }),
        save: jest.fn(async (changes) => {
          stored = { ...stored, ...changes };
          return stored;
        }),
        update: jest.fn(async (_id, changes) => {
          stored = { ...stored, ...changes };
          return { affected: 1 };
        }),
      } as unknown as Repository<Product>;
      const service = new CatalogService(
        {} as Repository<Unit>,
        {} as Repository<Category>,
        {} as Repository<Color>,
        productRepo,
        { log: jest.fn() } as unknown as AuditService,
      );

      const updated = await service.updateProduct(
        1,
        { code: 'SILK-1', name: 'Blue Silk', price: 21, stock },
        { id: 2, name: 'Staff' } as User,
      );

      expect(updated).toMatchObject({ name: 'Blue Silk', price: 21, stock: 23.125 });
    },
  );

  it('imports opening stock for new SKUs and keeps stock for existing ones', async () => {
    const existing = { id: 1, code: 'SILK-1', stock: '23.1250' };
    const stocks = new Map([['SILK-1', existing.stock]]);
    const repo = {
      find: async () => [existing],
      createQueryBuilder: () => ({
        where() { return this; },
        orderBy() { return this; },
        setLock() { return this; },
        async getMany() { return [existing]; },
      }),
      update: async (_id: number, changes: Partial<Product>) => {
        if (changes.stock !== undefined) stocks.set('SILK-1', changes.stock);
      },
      insert: async (changes: Product) => {
        stocks.set(changes.code, changes.stock);
      },
      manager: {
        transaction: (run: (manager: { getRepository: () => unknown }) => unknown) =>
          run({ getRepository: () => repo }),
      },
    };
    const service = new CatalogService(
      {} as Repository<Unit>,
      {} as Repository<Category>,
      {} as Repository<Color>,
      repo as unknown as Repository<Product>,
      { log: jest.fn() } as unknown as AuditService,
    );
    const csv = 'code,name,price,stock\nSILK-1,Blue Silk,21,25\nSILK-2,Gold Silk,22,11.25';

    const preview = await service.previewImport(csv);
    expect(preview.rows).toMatchObject([
      { action: 'update', stock: 23.125 },
      { action: 'create', stock: 11.25 },
    ]);
    await service.applyImport(csv, { id: 2, name: 'Staff' } as User);

    expect(stocks).toEqual(new Map([['SILK-1', '23.1250'], ['SILK-2', '11.2500']]));
  });
});

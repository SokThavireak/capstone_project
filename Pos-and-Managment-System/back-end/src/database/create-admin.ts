import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from './data-source';
import { UserGroup } from '../users/entities/user-group.entity';
import { User } from '../users/entities/user.entity';

async function run() {
  if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASSWORD?.trim()) {
    throw new Error('Set ADMIN_PASSWORD before creating a production administrator');
  }

  await AppDataSource.initialize();
  const groupRepo = AppDataSource.getRepository(UserGroup);
  const userRepo = AppDataSource.getRepository(User);

  const defaultGroups = [
    {
      name: 'Super Administrator',
      code: 'ADMIN',
      description: 'Full system management, POS terminal, catalog, and store settings',
      status: 1,
    },
    {
      name: 'Boutique Cashier',
      code: 'CASHIER',
      description: 'POS sales terminal, customer orders, returns, and receipt printing',
      status: 1,
    },
    {
      name: 'Inventory Auditor',
      code: 'AUDITOR',
      description: 'Stock adjustments, bolt measurements, fabric receiving and counts',
      status: 1,
    },
  ];

  for (const g of defaultGroups) {
    const exists = await groupRepo.findOne({ where: { code: g.code } });
    if (!exists) {
      await groupRepo.save(groupRepo.create(g));
    }
  }

  const adminGroup = await groupRepo.findOneOrFail({ where: { code: 'ADMIN' } });
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const email = process.env.ADMIN_EMAIL || 'admin@pidankhmersilk.com';
  const name = process.env.ADMIN_NAME || 'Super Admin';

  const existing = await userRepo.findOne({ where: { username } });
  if (existing) {
    console.log(`Admin user "${username}" already exists (id=${existing.id}).`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    const saved = await userRepo.save(
      userRepo.create({
        groupId: adminGroup.id,
        name,
        username,
        email,
        phone: '+855 12 345 678',
        passwordHash,
        statusId: 1,
      }),
    );
    console.log(`Created administrator "${saved.username}" (id=${saved.id}).`);
  }

  await AppDataSource.destroy();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

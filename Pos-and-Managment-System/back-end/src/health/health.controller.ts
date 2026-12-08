import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async check() {
    const rows = await this.dataSource.query(
      `SELECT COUNT(*)::int AS count FROM migrations`,
    );
    const migrationCount = rows?.[0]?.count ?? 0;
    if (migrationCount < 1) {
      throw new Error('Database schema not migrated');
    }
    return {
      status: 'ok',
      migrations: migrationCount,
      timestamp: new Date().toISOString(),
      timezone: process.env.BUSINESS_TIMEZONE || 'Asia/Phnom_Penh',
    };
  }
}

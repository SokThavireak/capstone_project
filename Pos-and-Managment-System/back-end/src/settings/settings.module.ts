import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoreSetting } from './entities/store-setting.entity';
import { SettingsController } from './settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([StoreSetting])],
  controllers: [SettingsController],
  exports: [TypeOrmModule],
})
export class SettingsModule {}

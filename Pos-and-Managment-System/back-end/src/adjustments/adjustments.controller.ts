import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdjustmentsService } from './adjustments.service';
import { CreateAdjustmentDto } from './dto/adjustments.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('adjustments')
@UseGuards(SessionGuard, RolesGuard)
export class AdjustmentsController {
  constructor(private readonly adjustmentsService: AdjustmentsService) {}

  @Get()
  @Roles('ADMIN', 'AUDITOR', 'CASHIER')
  list() {
    return this.adjustmentsService.listAdjustments();
  }

  @Get(':id')
  @Roles('ADMIN', 'AUDITOR', 'CASHIER')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.adjustmentsService.getAdjustment(id);
  }

  @Post()
  @Roles('ADMIN', 'AUDITOR')
  create(@Body() dto: CreateAdjustmentDto, @CurrentUser() actor: User) {
    return this.adjustmentsService.createAdjustment(dto, actor);
  }

  @Delete(':id')
  @Roles('ADMIN', 'AUDITOR')
  reverseViaDelete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.adjustmentsService.reverseAdjustment(id, actor);
  }

  @Post(':id/reverse')
  @Roles('ADMIN', 'AUDITOR')
  reverseViaPost(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.adjustmentsService.reverseAdjustment(id, actor);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import {
  CreateGroupDto,
  CreateUserDto,
  UpdateGroupDto,
  UpdateUserDto,
} from './dto/users.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from './entities/user.entity';

@Controller()
@UseGuards(SessionGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users')
  listUsers() {
    return this.usersService.listUsers();
  }

  @Get('users/:id')
  getUser(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.getUser(id);
  }

  @Post('users')
  createUser(@Body() dto: CreateUserDto, @CurrentUser() actor: User) {
    return this.usersService.createUser(dto, actor);
  }

  @Put('users/:id')
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: User,
  ) {
    return this.usersService.updateUser(id, dto, actor);
  }

  @Delete('users/:id')
  retireUser(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() actor: User,
  ) {
    return this.usersService.retireUser(id, actor);
  }

  @Get('groups')
  listGroups() {
    return this.usersService.listGroups();
  }

  @Post('groups')
  createGroup(@Body() dto: CreateGroupDto, @CurrentUser() actor: User) {
    return this.usersService.createGroup(dto, actor);
  }

  @Put('groups/:id')
  updateGroup(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGroupDto,
    @CurrentUser() actor: User,
  ) {
    return this.usersService.updateGroup(id, dto, actor);
  }

  @Delete('groups/:id')
  deleteGroup(@Param('id', ParseIntPipe) id: number, @CurrentUser() actor: User) {
    return this.usersService.deleteGroup(id, actor);
  }
}

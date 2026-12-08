import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { SessionGuard } from '../common/guards/session.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    const cookieName = process.env.SESSION_COOKIE_NAME || 'pidan_session';
    const isSecure = process.env.COOKIE_SECURE === 'true';

    res.cookie(cookieName, result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecure,
      expires: result.expiresAt,
      path: '/',
    });

    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieName = process.env.SESSION_COOKIE_NAME || 'pidan_session';
    const token = req.cookies?.[cookieName];
    await this.authService.logout(token);
    res.clearCookie(cookieName, { path: '/' });
    return { success: true };
  }

  @Get('me')
  @UseGuards(SessionGuard)
  async me(@CurrentUser() user: User) {
    return { user: this.authService.sanitizeUser(user) };
  }
}

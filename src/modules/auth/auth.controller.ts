import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, UpdateProfileDto } from './auth.dto';
import { CurrentUser, Public } from './auth.decorators';
import type { AuthUser } from './auth.decorators';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() body: LoginDto) {
    return this.authService.login(body.email, body.password);
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthUser) {
    return this.authService.getMe(user.id);
  }

  @Patch('me')
  async updateMe(@CurrentUser() user: AuthUser, @Body() body: UpdateProfileDto) {
    try {
      return await this.authService.updateMe(user.id, body);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      throw new BadRequestException(message);
    }
  }
}

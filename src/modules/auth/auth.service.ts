import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PublicUser, UsersService } from '../users/users.service';
import { User } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await this.usersService.validatePassword(user, password);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueSession(user);
  }

  issueSession(user: User): { token: string; user: PublicUser } {
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      token,
      user: this.usersService.toPublic(user),
    };
  }

  async getMe(userId: number): Promise<PublicUser> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Session expired');
    }
    return this.usersService.toPublic(user);
  }

  async updateMe(
    userId: number,
    input: {
      name?: string;
      email?: string;
      phone?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ): Promise<PublicUser> {
    try {
      const user = await this.usersService.updateProfile(userId, input);
      return this.usersService.toPublic(user);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      if (message === 'User not found') {
        throw new UnauthorizedException('Session expired');
      }
      throw error;
    }
  }
}

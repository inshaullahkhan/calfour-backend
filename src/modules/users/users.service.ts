import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User, UserRole } from './user.entity';

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
};

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async onModuleInit() {
    await this.ensureAdminSeed();
  }

  toPublic(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? undefined,
      role: user.role,
    };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  findById(id: number): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async createCustomer(input: {
    name: string;
    email: string;
    phone?: string;
    password?: string;
  }): Promise<{ user: User; isNew: boolean }> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.findByEmail(email);
    if (existing) {
      if (existing.role === 'admin') {
        throw new Error('This email is reserved for studio admin access');
      }
      let dirty = false;
      if (input.name?.trim() && existing.name !== input.name.trim()) {
        existing.name = input.name.trim();
        dirty = true;
      }
      if (input.phone?.trim() && existing.phone !== input.phone.trim()) {
        existing.phone = input.phone.trim();
        dirty = true;
      }
      if (dirty) {
        await this.usersRepository.save(existing);
      }
      return { user: existing, isNew: false };
    }

    const password = input.password ?? this.randomPassword();
    const user = this.usersRepository.create({
      name: input.name.trim(),
      email,
      phone: input.phone?.trim() || null,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'customer',
    });
    const saved = await this.usersRepository.save(user);
    return { user: saved, isNew: true };
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async updateProfile(
    userId: number,
    input: {
      name?: string;
      email?: string;
      phone?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ): Promise<User> {
    const user = await this.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (input.currentPassword !== undefined || input.newPassword !== undefined) {
      if (!input.currentPassword || !input.newPassword) {
        throw new Error('Current and new password are required');
      }
      const ok = await this.validatePassword(user, input.currentPassword);
      if (!ok) {
        throw new Error('Current password is incorrect');
      }
      user.passwordHash = await bcrypt.hash(input.newPassword, 10);
    }

    if (input.name !== undefined) user.name = input.name.trim();
    if (input.phone !== undefined) user.phone = input.phone.trim() || null;
    if (input.email !== undefined) {
      const email = input.email.trim().toLowerCase();
      if (email !== user.email) {
        const taken = await this.findByEmail(email);
        if (taken && taken.id !== user.id) {
          throw new Error('Email is already in use');
        }
        user.email = email;
      }
    }

    return this.usersRepository.save(user);
  }

  private async ensureAdminSeed() {
    const email = (process.env.ADMIN_EMAIL || 'admin@calfour.com').trim().toLowerCase();
    const existing = await this.findByEmail(email);
    if (existing) return;

    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const admin = this.usersRepository.create({
      name: process.env.ADMIN_NAME || 'Calfour Admin',
      email,
      phone: process.env.ADMIN_PHONE || null,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'admin',
    });
    await this.usersRepository.save(admin);
  }

  private randomPassword(): string {
    return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

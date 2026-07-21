import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdir, rm, writeFile } from 'fs/promises';
import { join } from 'path';
import { Repository } from 'typeorm';
import { AuthService } from '../auth/auth.service';
import type { AuthUser } from '../auth/auth.decorators';
import { UsersService } from '../users/users.service';
import { Order } from './order.entity';
import type {
  OrderStatus,
  PaymentStatus,
  ShirtSize,
  ShirtTheme,
  ShirtUse,
} from './order.entity';
import { GoogleSheetsService } from './google-sheets.service';
import { OrderEmailService } from './order-email.service';
import { UpdateOrderDto } from './orders.dto';
import { getPublicApiUrl } from '../../config/env.config';

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  shirtTheme?: string;
  size?: string;
  shirtUse?: string;
  paymentTransactionId?: string;
  totalAmount?: string;
  designItemCount?: string;
  quantity?: string;
}

interface OrderUploadFiles {
  paymentScreenshot: Express.Multer.File;
  frontImage: Express.Multer.File;
  backImage: Express.Multer.File;
  pdf: Express.Multer.File;
}

export type OrderResponse = {
  id: number;
  customerName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  shirtTheme: ShirtTheme;
  size?: ShirtSize;
  shirtUse?: ShirtUse;
  paymentTransactionId?: string;
  totalAmount?: number;
  designItemCount?: number;
  quantity?: number;
  isNewCustomer?: boolean;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  userId?: number | null;
  adminNotes?: string;
  assets: {
    frontImageUrl?: string;
    backImageUrl?: string;
    pdfUrl?: string;
    paymentScreenshotUrl?: string;
  };
};

@Injectable()
export class OrdersService {
  private readonly uploadsRoot = join(process.cwd(), 'uploads', 'orders');

  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly googleSheetsService: GoogleSheetsService,
    private readonly orderEmailService: OrderEmailService,
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  toResponse(order: Order): OrderResponse {
    return {
      id: order.id,
      customerName: order.customerName,
      phone: order.phone,
      email: order.email ?? undefined,
      address: order.address ?? undefined,
      notes: order.notes ?? undefined,
      shirtTheme: order.shirtTheme,
      size: order.size ?? undefined,
      shirtUse: order.shirtUse ?? undefined,
      paymentTransactionId: order.paymentTransactionId ?? undefined,
      totalAmount:
        order.totalAmount != null ? Number(order.totalAmount) : undefined,
      designItemCount: order.designItemCount ?? undefined,
      quantity: order.quantity ?? undefined,
      isNewCustomer: order.isNewCustomer,
      status: order.status,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      userId: order.userId ?? null,
      adminNotes: order.adminNotes ?? undefined,
      assets: {
        frontImageUrl: this.toPublicUrl(order.frontImagePath),
        backImageUrl: this.toPublicUrl(order.backImagePath),
        pdfUrl: this.toPublicUrl(order.pdfPath),
        paymentScreenshotUrl: this.toPublicUrl(order.paymentScreenshotPath),
      },
    };
  }

  async create(input: CreateOrderInput, files: OrderUploadFiles, authUser?: AuthUser) {
    const customerName = input.customerName?.trim();
    const phone = input.phone?.trim();
    const email = input.email?.trim().toLowerCase();

    if (!customerName || !phone) {
      throw new BadRequestException('Customer name and phone are required');
    }
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    if (!input.paymentTransactionId?.trim()) {
      throw new BadRequestException('Payment transaction ID is required');
    }
    if (!input.size || !['S', 'M', 'L', 'XL'].includes(input.size)) {
      throw new BadRequestException('Valid shirt size (S, M, L, XL) is required');
    }
    if (!input.shirtUse || !['gym_sports', 'casual'].includes(input.shirtUse)) {
      throw new BadRequestException('Please select gym/sports use or casual use');
    }

    let user =
      authUser?.role === 'customer'
        ? await this.usersService.findById(authUser.id)
        : null;
    let isNewCustomer = false;

    // Never attach checkout to an admin account (leftover studio sessions).
    if (!user || user.role !== 'customer') {
      try {
        const result = await this.usersService.createCustomer({
          name: customerName,
          email,
          phone,
        });
        user = result.user;
        isNewCustomer = result.isNew;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Could not create customer account';
        throw new BadRequestException(message);
      }
    } else if (user.email !== email) {
      // Logged-in customer used a different checkout email — prefer the order email account.
      try {
        const result = await this.usersService.createCustomer({
          name: customerName,
          email,
          phone,
        });
        user = result.user;
        isNewCustomer = result.isNew;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Could not create customer account';
        throw new BadRequestException(message);
      }
    }

    const order = this.ordersRepository.create({
      customerName,
      phone,
      email,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
      shirtTheme: input.shirtTheme === 'black' ? 'black' : 'white',
      size: input.size as ShirtSize,
      shirtUse: input.shirtUse as ShirtUse,
      paymentTransactionId: input.paymentTransactionId.trim(),
      totalAmount: this.parseDecimal(input.totalAmount),
      designItemCount: this.parseIntOrNull(input.designItemCount),
      quantity: this.parseIntOrNull(input.quantity) ?? 1,
      isNewCustomer,
      status: 'pending',
      paymentStatus: 'unpaid',
      userId: user.id,
      paymentScreenshotPath: '',
      frontImagePath: '',
      backImagePath: '',
      pdfPath: '',
    });

    const saved = await this.ordersRepository.save(order);
    const orderId = String(saved.id);
    await mkdir(join(this.uploadsRoot, orderId), { recursive: true });

    saved.paymentScreenshotPath = await this.persistFile(
      orderId,
      'payment-screenshot',
      files.paymentScreenshot,
    );
    saved.frontImagePath = await this.persistFile(orderId, 'front', files.frontImage);
    saved.backImagePath = await this.persistFile(orderId, 'back', files.backImage);
    saved.pdfPath = await this.persistFile(orderId, 'design', files.pdf);

    const finalOrder = await this.ordersRepository.save(saved);
    void this.googleSheetsService.syncOrder(finalOrder, files);
    void this.orderEmailService.sendOrderConfirmation(finalOrder);

    const session = this.authService.issueSession(user);
    return {
      message: 'Order placed successfully',
      orderId: finalOrder.id,
      token: session.token,
      user: session.user,
      order: this.toResponse(finalOrder),
      isNewCustomer,
    };
  }

  async findAllForAdmin(): Promise<OrderResponse[]> {
    const orders = await this.ordersRepository.find({
      order: { createdAt: 'DESC' },
    });
    return orders.map((order) => this.toResponse(order));
  }

  async findMine(userId: number): Promise<OrderResponse[]> {
    const orders = await this.ordersRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return orders.map((order) => this.toResponse(order));
  }

  async findOneForUser(id: number, authUser: AuthUser): Promise<OrderResponse> {
    const order = await this.ordersRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (authUser.role !== 'admin' && order.userId !== authUser.id) {
      throw new ForbiddenException('You do not have access to this order');
    }
    return this.toResponse(order);
  }

  async track(orderId: number, email: string) {
    const order = await this.ordersRepository.findOne({ where: { id: orderId } });
    if (!order || !order.email) {
      throw new NotFoundException('Order not found or email does not match');
    }
    if (order.email.toLowerCase() !== email.trim().toLowerCase()) {
      throw new NotFoundException('Order not found or email does not match');
    }

    let user = order.userId
      ? await this.usersService.findById(order.userId)
      : null;

    // Older orders may be linked to an admin session — always resolve a customer account.
    if (!user || user.role !== 'customer') {
      user = await this.usersService.findByEmail(order.email);
    }

    if (!user || user.role !== 'customer') {
      try {
        const created = await this.usersService.createCustomer({
          name: order.customerName,
          email: order.email,
          phone: order.phone ?? undefined,
        });
        user = created.user;
      } catch {
        return { order: this.toResponse(order) };
      }
    }

    if (order.userId !== user.id) {
      order.userId = user.id;
      await this.ordersRepository.save(order);
    }

    const session = this.authService.issueSession(user);
    return {
      order: this.toResponse(order),
      token: session.token,
      user: session.user,
    };
  }

  async update(id: number, dto: UpdateOrderDto): Promise<OrderResponse> {
    const order = await this.ordersRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (dto.status !== undefined) order.status = dto.status;
    if (dto.paymentStatus !== undefined) order.paymentStatus = dto.paymentStatus;
    if (dto.adminNotes !== undefined) {
      order.adminNotes = dto.adminNotes.trim() || null;
    }

    const saved = await this.ordersRepository.save(order);
    return this.toResponse(saved);
  }

  async remove(id: number): Promise<{ message: string; orderId: number }> {
    const order = await this.ordersRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    await this.ordersRepository.remove(order);
    await rm(join(this.uploadsRoot, String(id)), { recursive: true, force: true }).catch(
      () => undefined,
    );

    return { message: 'Order deleted successfully', orderId: id };
  }

  private toPublicUrl(relativePath: string | null | undefined): string | undefined {
    if (!relativePath) return undefined;
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const path = `/uploads/${normalized}`;
    const base = getPublicApiUrl();
    return base ? `${base}${path}` : path;
  }

  private async persistFile(
    orderId: string,
    baseName: string,
    file: Express.Multer.File,
  ): Promise<string> {
    const extension = this.resolveExtension(file);
    const relativePath = join('orders', orderId, `${baseName}${extension}`);
    const absolutePath = join(process.cwd(), 'uploads', relativePath);
    await writeFile(absolutePath, file.buffer);
    return relativePath.replace(/\\/g, '/');
  }

  private resolveExtension(file: Express.Multer.File): string {
    const mime = file.mimetype?.toLowerCase() ?? '';
    if (mime.includes('pdf')) return '.pdf';
    if (mime.includes('png')) return '.png';
    if (mime.includes('jpeg') || mime.includes('jpg')) return '.jpg';
    if (mime.includes('webp')) return '.webp';
    const original = file.originalname?.toLowerCase() ?? '';
    const dot = original.lastIndexOf('.');
    if (dot >= 0) return original.slice(dot);
    return '.bin';
  }

  private parseDecimal(value?: string): string | null {
    if (value == null || value === '') return null;
    const num = Number(value);
    if (Number.isNaN(num)) return null;
    return num.toFixed(2);
  }

  private parseIntOrNull(value?: string): number | null {
    if (value == null || value === '') return null;
    const num = Number.parseInt(value, 10);
    return Number.isNaN(num) ? null : num;
  }
}

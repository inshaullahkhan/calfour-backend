import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { Repository } from 'typeorm';
import { Order } from './order.entity';
import { GoogleSheetsService } from './google-sheets.service';

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  shirtTheme?: string;
}

interface OrderUploadFiles {
  paymentScreenshot: Express.Multer.File;
  frontImage: Express.Multer.File;
  backImage: Express.Multer.File;
  pdf: Express.Multer.File;
}

@Injectable()
export class OrdersService {
  private readonly uploadsRoot = join(process.cwd(), 'uploads', 'orders');

  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
    private readonly googleSheetsService: GoogleSheetsService,
  ) {}

  async create(input: CreateOrderInput, files: OrderUploadFiles): Promise<Order> {
    const customerName = input.customerName?.trim();
    const phone = input.phone?.trim();

    if (!customerName || !phone) {
      throw new BadRequestException('Customer name and phone are required');
    }

    const order = this.ordersRepository.create({
      customerName,
      phone,
      email: input.email?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
      shirtTheme: input.shirtTheme === 'black' ? 'black' : 'white',
      paymentScreenshotPath: '',
      frontImagePath: '',
      backImagePath: '',
      pdfPath: '',
    });

    const saved = await this.ordersRepository.save(order);
    const orderId = String(saved.id);
    const orderDir = join(this.uploadsRoot, orderId);
    await mkdir(orderDir, { recursive: true });

    const paymentScreenshotPath = await this.persistFile(
      orderId,
      'payment-screenshot',
      files.paymentScreenshot,
    );
    const frontImagePath = await this.persistFile(orderId, 'front', files.frontImage);
    const backImagePath = await this.persistFile(orderId, 'back', files.backImage);
    const pdfPath = await this.persistFile(orderId, 'design', files.pdf);

    saved.paymentScreenshotPath = paymentScreenshotPath;
    saved.frontImagePath = frontImagePath;
    saved.backImagePath = backImagePath;
    saved.pdfPath = pdfPath;

    const finalOrder = await this.ordersRepository.save(saved);

    void this.googleSheetsService.syncOrder(finalOrder, files);

    return finalOrder;
  }

  findAll(): Promise<Order[]> {
    return this.ordersRepository.find({ order: { createdAt: 'DESC' } });
  }

  findOne(id: number): Promise<Order | null> {
    return this.ordersRepository.findOne({ where: { id } });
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
}

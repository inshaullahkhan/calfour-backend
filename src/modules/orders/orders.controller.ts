import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { OrdersService } from './orders.service';
import { Order } from './order.entity';

const MAX_FILE_SIZE = 12 * 1024 * 1024;

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findAll(): Promise<Order[]> {
    return this.ordersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Order | null> {
    return this.ordersService.findOne(+id);
  }

  @Post()
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'paymentScreenshot', maxCount: 1 },
        { name: 'frontImage', maxCount: 1 },
        { name: 'backImage', maxCount: 1 },
        { name: 'pdf', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        limits: { fileSize: MAX_FILE_SIZE },
      },
    ),
  )
  async create(
    @Body() body: Record<string, string>,
    @UploadedFiles()
    files: {
      paymentScreenshot?: Express.Multer.File[];
      frontImage?: Express.Multer.File[];
      backImage?: Express.Multer.File[];
      pdf?: Express.Multer.File[];
    },
  ): Promise<{ message: string; orderId: number }> {
    const paymentScreenshot = files.paymentScreenshot?.[0];
    const frontImage = files.frontImage?.[0];
    const backImage = files.backImage?.[0];
    const pdf = files.pdf?.[0];

    if (!paymentScreenshot || !frontImage || !backImage || !pdf) {
      throw new BadRequestException(
        'Payment screenshot, front image, back image, and PDF are required',
      );
    }

    const order = await this.ordersService.create(
      {
        customerName: body.customerName,
        phone: body.phone,
        email: body.email,
        address: body.address,
        notes: body.notes,
        shirtTheme: body.shirtTheme,
      },
      { paymentScreenshot, frontImage, backImage, pdf },
    );

    return {
      message: 'Order placed successfully',
      orderId: order.id,
    };
  }
}

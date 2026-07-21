import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { AuthUser } from '../auth/auth.decorators';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import { RolesGuard } from '../auth/roles.guard';
import { OrdersService } from './orders.service';
import { TrackOrderDto, UpdateOrderDto } from './orders.dto';

const MAX_FILE_SIZE = 12 * 1024 * 1024;

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @Roles('admin')
  @UseGuards(RolesGuard)
  findAll() {
    return this.ordersService.findAllForAdmin();
  }

  @Get('me')
  findMine(@CurrentUser() user: AuthUser) {
    return this.ordersService.findMine(user.id);
  }

  @Public()
  @Post('track')
  track(@Body() body: TrackOrderDto) {
    return this.ordersService.track(body.orderId, body.email);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.ordersService.findOneForUser(id, user);
  }

  @Patch(':id')
  @Roles('admin')
  @UseGuards(RolesGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateOrderDto,
  ) {
    return this.ordersService.update(id, body);
  }

  @Delete(':id')
  @Roles('admin')
  @UseGuards(RolesGuard)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.remove(id);
  }

  @Public()
  @Post()
  @UseGuards(OptionalJwtAuthGuard)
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
    @CurrentUser() user?: AuthUser,
  ) {
    const paymentScreenshot = files.paymentScreenshot?.[0];
    const frontImage = files.frontImage?.[0];
    const backImage = files.backImage?.[0];
    const pdf = files.pdf?.[0];

    if (!paymentScreenshot || !frontImage || !backImage || !pdf) {
      throw new BadRequestException(
        'Payment screenshot, front image, back image, and PDF are required',
      );
    }

    return this.ordersService.create(
      {
        customerName: body.customerName,
        phone: body.phone,
        email: body.email,
        address: body.address,
        notes: body.notes,
        shirtTheme: body.shirtTheme,
        size: body.size,
        shirtUse: body.shirtUse,
        paymentTransactionId: body.paymentTransactionId,
        totalAmount: body.totalAmount,
        designItemCount: body.designItemCount,
        quantity: body.quantity,
      },
      { paymentScreenshot, frontImage, backImage, pdf },
      user,
    );
  }
}

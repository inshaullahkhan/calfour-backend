import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { Order } from './order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { GoogleSheetsService } from './google-sheets.service';
import { OrderEmailService } from './order-email.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order]), UsersModule, AuthModule],
  controllers: [OrdersController],
  providers: [OrdersService, GoogleSheetsService, OrderEmailService],
})
export class OrdersModule {}

import { IsEmail, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import type { OrderStatus, PaymentStatus } from './order.entity';

export class TrackOrderDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId: number;

  @IsEmail()
  email: string;
}

export class UpdateOrderDto {
  @IsOptional()
  @IsIn([
    'pending',
    'confirmed',
    'in_production',
    'ready',
    'shipped',
    'delivered',
    'cancelled',
  ])
  status?: OrderStatus;

  @IsOptional()
  @IsIn(['unpaid', 'paid'])
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}

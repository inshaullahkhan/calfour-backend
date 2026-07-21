import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid';
export type ShirtTheme = 'white' | 'black';
export type ShirtSize = 'S' | 'M' | 'L' | 'XL';
export type ShirtUse = 'gym_sports' | 'casual';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  customerName: string;

  @Column({ type: 'varchar', length: 50 })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 20, default: 'white' })
  shirtTheme: ShirtTheme;

  @Column({ type: 'varchar', length: 10, nullable: true })
  size: ShirtSize | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  shirtUse: ShirtUse | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  paymentTransactionId: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  totalAmount: string | null;

  @Column({ type: 'int', nullable: true })
  designItemCount: number | null;

  @Column({ type: 'int', nullable: true, default: 1 })
  quantity: number | null;

  @Column({ type: 'boolean', default: false })
  isNewCustomer: boolean;

  @Column({ type: 'varchar', length: 30, default: 'pending' })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 20, default: 'unpaid' })
  paymentStatus: PaymentStatus;

  @Column({ type: 'text', nullable: true })
  adminNotes: string | null;

  @Column({ type: 'int', nullable: true })
  userId: number | null;

  @ManyToOne(() => User, (user) => user.orders, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'userId' })
  user: User | null;

  @Column({ type: 'varchar', length: 500 })
  paymentScreenshotPath: string;

  @Column({ type: 'varchar', length: 500 })
  frontImagePath: string;

  @Column({ type: 'varchar', length: 500 })
  backImagePath: string;

  @Column({ type: 'varchar', length: 500 })
  pdfPath: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

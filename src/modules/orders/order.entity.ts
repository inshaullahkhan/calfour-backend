import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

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

  @Column({ type: 'varchar', length: 50, default: 'white' })
  shirtTheme: string;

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
}

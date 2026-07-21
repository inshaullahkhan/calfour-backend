import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { Order } from './order.entity';

interface OrderUploadFiles {
  paymentScreenshot: Express.Multer.File;
  frontImage: Express.Multer.File;
  backImage: Express.Multer.File;
  pdf: Express.Multer.File;
}

interface Base64FilePayload {
  base64: string;
  mimeType: string;
  name: string;
}

@Injectable()
export class GoogleSheetsService {
  private readonly logger = new Logger(GoogleSheetsService.name);

  async syncOrder(order: Order, files: OrderUploadFiles): Promise<void> {
    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL?.trim();
    if (!scriptUrl) {
      return;
    }

    const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET?.trim() ?? '';

    const payload = {
      secret,
      orderId: order.id,
      customerName: order.customerName,
      phone: order.phone,
      email: order.email ?? '',
      address: order.address ?? '',
      notes: order.notes ?? '',
      shirtTheme: order.shirtTheme,
      shirtUse: order.shirtUse ?? '',
      createdAt: order.createdAt?.toISOString() ?? new Date().toISOString(),
      paymentScreenshot: this.toBase64Payload(files.paymentScreenshot),
      frontImage: this.toBase64Payload(files.frontImage),
      backImage: this.toBase64Payload(files.backImage),
      pdf: this.toBase64Payload(files.pdf),
    };

    try {
      const response = await axios.post(scriptUrl, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 120_000,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });

      if (response.data?.ok === false) {
        throw new Error(response.data?.error ?? 'Apps Script returned an error');
      }

      this.logger.log(`Order #${order.id} synced to Google Sheets`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Google Sheets sync failed for order #${order.id}: ${message}`);
    }
  }

  private toBase64Payload(file: Express.Multer.File): Base64FilePayload {
    return {
      base64: file.buffer.toString('base64'),
      mimeType: file.mimetype || 'application/octet-stream',
      name: file.originalname || 'file',
    };
  }
}

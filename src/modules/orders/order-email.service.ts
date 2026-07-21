import { Injectable, Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { Order, ShirtSize, ShirtUse } from './order.entity';

const SHIRT_SIZE_LABELS: Record<ShirtSize, string> = {
  S: 'Small (S)',
  M: 'Medium (M)',
  L: 'Large (L)',
  XL: 'Extra large (XL)',
};

const SHIRT_USE_LABELS: Record<ShirtUse, string> = {
  gym_sports: 'Gym / sports use',
  casual: 'Simple casual use',
};

@Injectable()
export class OrderEmailService {
  private readonly logger = new Logger(OrderEmailService.name);
  private transporter: Transporter | null = null;

  async sendOrderConfirmation(order: Order): Promise<void> {
    const to = order.email?.trim();
    if (!to) {
      return;
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      return;
    }

    const fromAddress = process.env.MAIL_FROM?.trim() || 'info@calfour.com';
    const fromName = process.env.MAIL_FROM_NAME?.trim() || 'Calfour';
    const subject = `Your Calfour order #${order.id} is confirmed`;
    const text = this.buildText(order);
    const html = this.buildHtml(order);

    try {
      await transporter.sendMail({
        from: `"${fromName}" <${fromAddress}>`,
        to,
        replyTo: fromAddress,
        subject,
        text,
        html,
      });
      this.logger.log(`Order confirmation email sent for order #${order.id} to ${to}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Order confirmation email failed for order #${order.id}: ${message}`);
    }
  }

  private getTransporter(): Transporter | null {
    if (this.transporter) {
      return this.transporter;
    }

    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();

    if (!host || !user || !pass) {
      this.logger.warn(
        'Order emails disabled: set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env',
      );
      return null;
    }

    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
      process.env.SMTP_SECURE === 'true' || (process.env.SMTP_SECURE !== 'false' && port === 465);

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    return this.transporter;
  }

  private buildText(order: Order): string {
    const lines = [
      `Hi ${order.customerName},`,
      '',
      'Thank you for your order with Calfour. Here are your order details:',
      '',
      ...this.detailLines(order),
      '',
      this.trackOrderLine(order),
      '',
      'We are reviewing your payment and will update you once it is confirmed.',
      '',
      'Questions? Reply to this email or contact us at info@calfour.com.',
      '',
      '— The Calfour team',
    ];

    return lines.join('\n');
  }

  private buildHtml(order: Order): string {
    const rows = this.detailLines(order)
      .map((line) => {
        const separator = line.indexOf(': ');
        if (separator === -1) {
          return `<tr><td colspan="2" style="padding:8px 0;color:#334155;">${this.escapeHtml(line)}</td></tr>`;
        }
        const label = line.slice(0, separator);
        const value = line.slice(separator + 2);
        return `
          <tr>
            <td style="padding:8px 12px 8px 0;color:#64748b;vertical-align:top;white-space:nowrap;">${this.escapeHtml(label)}</td>
            <td style="padding:8px 0;color:#0f172a;font-weight:600;">${this.escapeHtml(value)}</td>
          </tr>`;
      })
      .join('');

    const trackUrl = this.trackOrderUrl(order);

    return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f8fafc;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 12px;">
                <p style="margin:0 0 8px;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;">Calfour</p>
                <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;">Order confirmed</h1>
                <p style="margin:0;color:#475569;line-height:1.6;">Hi ${this.escapeHtml(order.customerName)}, thank you for your order. Here are the details we received.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 28px 20px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #f1f5f9;">
                  ${rows}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 28px 24px;">
                <p style="margin:0 0 16px;color:#475569;line-height:1.6;">We are reviewing your payment and will update you once it is confirmed.</p>
                <a href="${this.escapeHtml(trackUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:12px;">Track your order</a>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px 24px;border-top:1px solid #f1f5f9;color:#64748b;font-size:13px;line-height:1.6;">
                Questions? Reply to this email or contact us at <a href="mailto:info@calfour.com" style="color:#0f172a;">info@calfour.com</a>.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  }

  private detailLines(order: Order): string[] {
    const lines = [
      `Order ID: #${order.id}`,
      `Placed: ${this.formatDate(order.createdAt)}`,
      `Name: ${order.customerName}`,
      `Phone: ${order.phone}`,
      `Email: ${order.email ?? '—'}`,
    ];

    if (order.address) {
      lines.push(`Delivery address: ${order.address}`);
    }

    lines.push(`Shirt: ${order.shirtTheme === 'black' ? 'Black' : 'White'}`);

    if (order.size) {
      lines.push(`Size: ${SHIRT_SIZE_LABELS[order.size]}`);
    }

    if (order.shirtUse) {
      lines.push(`Intended use: ${SHIRT_USE_LABELS[order.shirtUse]}`);
    }

    lines.push(`Quantity: ${order.quantity ?? 1}`);

    if (order.designItemCount != null) {
      lines.push(`Design items: ${order.designItemCount}`);
    }

    if (order.totalAmount != null) {
      lines.push(`Total amount: ${this.formatPrice(Number(order.totalAmount))}`);
    }

    if (order.paymentTransactionId) {
      lines.push(`Payment reference: ${order.paymentTransactionId}`);
    }

    lines.push('Payment status: Under review');
    lines.push('Order status: Pending');

    if (order.notes) {
      lines.push(`Your notes: ${order.notes}`);
    }

    return lines;
  }

  private trackOrderUrl(order: Order): string {
    const base = (process.env.PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const params = new URLSearchParams({
      orderId: String(order.id),
      email: order.email ?? '',
    });
    return `${base}/track-order?${params.toString()}`;
  }

  private trackOrderLine(order: Order): string {
    return `Track your order: ${this.trackOrderUrl(order)}`;
  }

  private formatDate(value: Date): string {
    return new Intl.DateTimeFormat('en-PK', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(value);
  }

  private formatPrice(amount: number): string {
    return `Rs. ${amount.toLocaleString('en-PK')}`;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { ProductsService } from '../products/products.service';
import { CustomersService } from '../customers/customers.service';
import { WebhookStatus } from '@prisma/client';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly ordersService: OrdersService,
    private readonly productsService: ProductsService,
    private readonly customersService: CustomersService,
  ) {}

  async verifyWebhook(hmac: string, body: string): Promise<boolean> {
    const secret = this.configService.get<string>('shopify.apiSecret');
    const crypto = await import('crypto');
    const calculatedHmac = crypto
      .createHmac('sha256', secret)
      .update(body, 'utf8')
      .digest('base64');

    if (calculatedHmac.length !== hmac.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(calculatedHmac),
      Buffer.from(hmac),
    );
  }

  async processWebhook(
    topic: string,
    shop: string,
    payload: any,
  ): Promise<void> {
    const merchant = await this.prisma.merchant.findUnique({
      where: { shop },
    });

    if (!merchant || !merchant.isActive) {
      this.logger.warn(`Webhook received for inactive/uninstalled shop: ${shop}`);
      return;
    }

    const logEntry = await this.prisma.webhookLog.create({
      data: {
        merchantId: merchant.id,
        topic,
        payload,
        status: 'RECEIVED',
      },
    });

    try {
      switch (topic) {
        case 'orders/create':
          await this.handleOrderCreate(merchant.id, payload);
          break;
        case 'orders/updated':
          await this.handleOrderUpdate(merchant.id, payload);
          break;
        case 'orders/cancelled':
          await this.handleOrderCancel(merchant.id, payload);
          break;
        case 'refunds/create':
          await this.handleRefundCreate(merchant.id, payload);
          break;
        case 'products/update':
          await this.handleProductUpdate(merchant.id, payload);
          break;
        case 'customers/create':
        case 'customers/update':
          await this.handleCustomerEvent(merchant.id, payload);
          break;
        case 'shop/redact':
          await this.handleShopRedact(merchant.id);
          break;
        default:
          this.logger.warn(`Unknown webhook topic: ${topic}`);
      }

      await this.prisma.webhookLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'PROCESSED',
          processedAt: new Date(),
        },
      });

      this.logger.log(`Webhook ${topic} processed for shop ${shop}`);
    } catch (error) {
      this.logger.error(
        `Webhook processing failed for topic ${topic} shop ${shop}`,
        error,
      );

      await this.prisma.webhookLog.update({
        where: { id: logEntry.id },
        data: {
          status: 'FAILED',
          errorMessage: error.message,
          retryCount: { increment: 1 },
        },
      });

      if (logEntry.retryCount < 3) {
        await this.scheduleRetry(logEntry.id, topic, shop, payload);
      }
    }
  }

  private async handleOrderCreate(merchantId: string, payload: any) {
    await this.ordersService.processOrderUpdate(merchantId, payload);
  }

  private async handleOrderUpdate(merchantId: string, payload: any) {
    await this.ordersService.processOrderUpdate(merchantId, payload);
  }

  private async handleOrderCancel(merchantId: string, payload: any) {
    const orderId = payload.id.toString();
    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        orderStatus: 'CANCELLED',
        cancelReason: payload.cancelReason,
        cancelledAt: new Date(),
      },
    });
    this.logger.log(`Order ${orderId} cancelled for merchant ${merchantId}`);
  }

  private async handleRefundCreate(merchantId: string, payload: any) {
    const transactions = payload.transactions || [];
    const totalRefunded = transactions.reduce(
      (sum: number, t: any) => sum + (t.amount || 0),
      0,
    );

    const orderId = payload.order_id?.toString();
    if (orderId) {
      const order = await this.prisma.order.findUnique({
        where: { id: orderId },
      });

      if (order) {
        const newRefundedAmount = (order.refundedAmount.toNumber() || 0) + totalRefunded;

        await this.prisma.order.update({
          where: { id: orderId },
          data: {
            refundedAmount: newRefundedAmount,
            orderStatus: newRefundedAmount >= order.totalPrice.toNumber()
              ? 'REFUNDED'
              : 'PARTIALLY_REFUNDED',
          },
        });
      }
    }
  }

  private async handleProductUpdate(merchantId: string, payload: any) {
    await this.productsService.processProductUpdate(merchantId, payload);
  }

  private async handleCustomerEvent(merchantId: string, payload: any) {
    await this.customersService.processCustomerCreate(merchantId, payload);
  }

  private async handleShopRedact(merchantId: string) {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.analyticsSnapshot.deleteMany({
        where: { merchantId, createdAt: { lte: fortyEightHoursAgo } },
      }),
      this.prisma.webhookLog.deleteMany({
        where: { merchantId, createdAt: { lte: fortyEightHoursAgo } },
      }),
    ]);

    this.logger.log(`Data redacted for merchant ${merchantId}`);
  }

  private async scheduleRetry(
    webhookLogId: string,
    topic: string,
    shop: string,
    payload: any,
  ) {
    setTimeout(async () => {
      try {
        await this.processWebhook(topic, shop, payload);
      } catch (error) {
        this.logger.error(`Retry failed for webhook ${webhookLogId}`, error);
      }
    }, 60000 * Math.pow(2, 3));
  }
}

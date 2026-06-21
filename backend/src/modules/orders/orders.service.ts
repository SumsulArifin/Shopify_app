import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    merchantId: string,
    params: {
      page?: number;
      limit?: number;
      status?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const {
      page = 1,
      limit = 20,
      status,
      startDate,
      endDate,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = params;

    const where: any = { merchantId };

    if (status) {
      where.orderStatus = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { orderNumber: parseInt(search) || undefined },
      ].filter(Boolean);
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          orderItems: true,
          customer: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(merchantId: string, orderId: string) {
    return this.prisma.order.findFirst({
      where: { id: orderId, merchantId },
      include: {
        orderItems: true,
        customer: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
      },
    });
  }

  async processOrderUpdate(
    merchantId: string,
    shopifyOrder: any,
  ) {
    const orderId = shopifyOrder.id.toString();
    const customerId = shopifyOrder.customer?.id?.toString();

    const orderData = {
      id: orderId,
      merchantId,
      orderNumber: shopifyOrder.orderNumber || shopifyOrder.name,
      email: shopifyOrder.email,
      currency: shopifyOrder.currency || 'USD',
      subtotalPrice: shopifyOrder.subtotalPrice || 0,
      totalPrice: shopifyOrder.totalPrice || 0,
      totalDiscount: shopifyOrder.totalDiscount || 0,
      totalTax: shopifyOrder.totalTax || 0,
      shippingPrice: shopifyOrder.shippingPrice || 0,
      financialStatus: shopifyOrder.financialStatus || '',
      fulfillmentStatus: shopifyOrder.fulfillmentStatus || '',
      orderStatus: this.mapOrderStatus(shopifyOrder),
      cancelReason: shopifyOrder.cancelReason,
      cancelledAt: shopifyOrder.cancelledAt ? new Date(shopifyOrder.cancelledAt) : null,
      refundedAmount: this.calculateRefundedAmount(shopifyOrder),
      sourceName: shopifyOrder.sourceName || 'web',
      customerId,
      country: shopifyOrder.shippingAddress?.country,
      province: shopifyOrder.shippingAddress?.province,
      city: shopifyOrder.shippingAddress?.city,
      processedAt: shopifyOrder.processedAt ? new Date(shopifyOrder.processedAt) : undefined,
    };

    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.upsert({
        where: { id: orderId },
        update: orderData,
        create: orderData,
      });

      if (shopifyOrder.lineItems?.edges) {
        const existingItems = await tx.orderItem.findMany({
          where: { orderId },
        });

        const itemIds = new Set(existingItems.map((i) => i.id));

        for (const edge of shopifyOrder.lineItems.edges) {
          const item = edge.node;
          const itemData = {
            orderId,
            productId: item.product?.id?.toString(),
            title: item.title,
            quantity: item.quantity || 1,
            price: item.price || 0,
            totalPrice: (item.price || 0) * (item.quantity || 1),
            sku: item.sku,
            variantId: item.variant?.id?.toString(),
            vendor: item.vendor,
          };

          await tx.orderItem.upsert({
            where: { id: item.id },
            update: itemData,
            create: { id: item.id, ...itemData },
          });
        }
      }

      if (customerId && shopifyOrder.customer) {
        await this.upsertCustomer(tx, merchantId, shopifyOrder.customer);
      }
    });

    this.logger.log(`Order ${orderId} processed for merchant ${merchantId}`);
  }

  private async upsertCustomer(tx: any, merchantId: string, customerData: any) {
    const customerId = customerData.id.toString();
    const existingOrders = await tx.order.count({
      where: { customerId, merchantId, orderStatus: { notIn: ['CANCELLED'] } },
    });

    const totalSpent = await tx.order.aggregate({
      where: { customerId, merchantId, orderStatus: { notIn: ['CANCELLED'] } },
      _sum: { totalPrice: true },
    });

    const lastOrder = await tx.order.findFirst({
      where: { customerId, merchantId },
      orderBy: { createdAt: 'desc' },
    });

    await tx.customer.upsert({
      where: { id: customerId },
      update: {
        email: customerData.email,
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        totalOrders: existingOrders,
        totalSpent: totalSpent._sum.totalPrice || 0,
        averageOrderValue: existingOrders > 0
          ? (totalSpent._sum.totalPrice?.toNumber() || 0) / existingOrders
          : 0,
        lastOrderDate: lastOrder?.createdAt,
        isReturning: existingOrders > 1,
      },
      create: {
        id: customerId,
        merchantId,
        email: customerData.email,
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        totalOrders: existingOrders,
        totalSpent: totalSpent._sum.totalPrice || 0,
        firstOrderDate: lastOrder?.createdAt,
        lastOrderDate: lastOrder?.createdAt,
        isReturning: false,
      },
    });
  }

  private mapOrderStatus(shopifyOrder: any): OrderStatus {
    if (shopifyOrder.cancelReason) return 'CANCELLED';
    if (shopifyOrder.fulfillmentStatus === 'fulfilled') return 'FULFILLED';
    if (shopifyOrder.financialStatus === 'refunded') return 'REFUNDED';
    return 'CONFIRMED';
  }

  private calculateRefundedAmount(shopifyOrder: any): number {
    if (!shopifyOrder.refunds?.length) return 0;
    return shopifyOrder.refunds.reduce(
      (sum: number, r: any) => sum + (r.totalRefunded || 0),
      0,
    );
  }
}

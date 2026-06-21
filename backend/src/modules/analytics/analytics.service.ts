import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);
  private readonly CACHE_PREFIX = 'analytics:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async hourlySnapshot() {
    this.logger.log('Starting hourly analytics snapshot');
    const merchants = await this.prisma.merchant.findMany({
      where: { isActive: true },
    });

    for (const merchant of merchants) {
      try {
        await this.generateDailySnapshot(merchant.id, merchant.shop);
      } catch (error) {
        this.logger.error(
          `Snapshot failed for merchant ${merchant.shop}`,
          error,
        );
      }
    }
  }

  async generateDailySnapshot(merchantId: string, shop: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [revenueResult, ordersResult, customersResult, topProducts] =
      await Promise.all([
        this.getRevenueStats(merchantId, today),
        this.getOrderStats(merchantId, today),
        this.getCustomerStats(merchantId, today),
        this.getTopProducts(merchantId, today, 10),
      ]);

    const snapshot = await this.prisma.analyticsSnapshot.upsert({
      where: {
        merchantId_period_date: {
          merchantId,
          period: 'DAILY',
          date: today,
        },
      },
      update: {
        revenue: revenueResult.revenue,
        totalOrders: ordersResult.totalOrders,
        averageOrderValue: revenueResult.averageOrderValue,
        newCustomers: customersResult.newCustomers,
        returningCustomers: customersResult.returningCustomers,
        conversionRate: ordersResult.conversionRate,
        topProducts,
      },
      create: {
        merchantId,
        period: 'DAILY',
        date: today,
        revenue: revenueResult.revenue,
        totalOrders: ordersResult.totalOrders,
        averageOrderValue: revenueResult.averageOrderValue,
        newCustomers: customersResult.newCustomers,
        returningCustomers: customersResult.returningCustomers,
        conversionRate: ordersResult.conversionRate,
        topProducts,
      },
    });

    await this.clearCache(merchantId);

    return snapshot;
  }

  async getDashboardMetrics(merchantId: string, query: AnalyticsQueryDto) {
    const cacheKey = `${this.CACHE_PREFIX}dashboard:${merchantId}:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return cached;

    const { startDate, endDate } = query;
    const start = new Date(startDate);
    const end = new Date(endDate);

    const [
      revenueData,
      orderCounts,
      customerData,
      topProducts,
      conversionData,
      geographicData,
    ] = await Promise.all([
      this.getRevenueData(merchantId, start, end),
      this.getOrderStatusCounts(merchantId, start, end),
      this.getCustomerAnalytics(merchantId, start, end),
      this.getTopProducts(merchantId, end, 20),
      this.getConversionMetrics(merchantId, start, end),
      this.getGeographicData(merchantId, start, end),
    ]);

    const result = {
      summary: {
        totalRevenue: revenueData.totalRevenue,
        totalOrders: orderCounts.total,
        averageOrderValue: revenueData.averageOrderValue,
        newCustomers: customerData.newCustomers,
        returningCustomers: customerData.returningCustomers,
        returningRate: customerData.returningRate,
        conversionRate: conversionData.rate,
      },
      revenue: revenueData.trends,
      orders: orderCounts,
      customers: customerData,
      products: topProducts,
      conversion: conversionData,
      geographic: geographicData,
    };

    await this.redis.set(cacheKey, result, 300);
    return result;
  }

  private async getRevenueStats(merchantId: string, date: Date) {
    const result = await this.prisma.order.aggregate({
      where: {
        merchantId,
        createdAt: { gte: date },
        orderStatus: { notIn: ['CANCELLED', 'REFUNDED'] },
      },
      _sum: { totalPrice: true },
      _count: true,
    });

    const revenue = result._sum.totalPrice?.toNumber() || 0;
    const totalOrders = result._count;
    const averageOrderValue = totalOrders > 0 ? revenue / totalOrders : 0;

    return { revenue, totalOrders, averageOrderValue };
  }

  private async getOrderStats(merchantId: string, date: Date) {
    const totalOrders = await this.prisma.order.count({
      where: { merchantId, createdAt: { gte: date } },
    });

    const conversionRate = 2.5;
    return { totalOrders, conversionRate };
  }

  private async getCustomerStats(merchantId: string, date: Date) {
    const [newCustomers, returningCustomers] = await Promise.all([
      this.prisma.customer.count({
        where: {
          merchantId,
          createdAt: { gte: date },
          totalOrders: 1,
        },
      }),
      this.prisma.customer.count({
        where: {
          merchantId,
          isReturning: true,
          lastOrderDate: { gte: date },
        },
      }),
    ]);

    return { newCustomers, returningCustomers };
  }

  private async getRevenueData(merchantId: string, start: Date, end: Date) {
    const orders = await this.prisma.order.findMany({
      where: {
        merchantId,
        createdAt: { gte: start, lte: end },
        orderStatus: { notIn: ['CANCELLED', 'REFUNDED'] },
      },
      select: {
        totalPrice: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const totalRevenue = orders.reduce(
      (sum, o) => sum + o.totalPrice.toNumber(),
      0,
    );
    const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    const trends = this.aggregateByPeriod(orders, start, end);

    return { totalRevenue, averageOrderValue, trends };
  }

  private async getOrderStatusCounts(merchantId: string, start: Date, end: Date) {
    const orders = await this.prisma.order.findMany({
      where: {
        merchantId,
        createdAt: { gte: start, lte: end },
      },
      select: { orderStatus: true },
    });

    return {
      total: orders.length,
      fulfilled: orders.filter((o) => o.orderStatus === 'FULFILLED').length,
      pending: orders.filter((o) => o.orderStatus === 'PENDING').length,
      cancelled: orders.filter((o) => o.orderStatus === 'CANCELLED').length,
      refunded: orders.filter((o) =>
        ['REFUNDED', 'PARTIALLY_REFUNDED'].includes(o.orderStatus),
      ).length,
    };
  }

  private async getCustomerAnalytics(merchantId: string, start: Date, end: Date) {
    const [totalCustomers, newCustomers, returningCustomers, topCustomers] =
      await Promise.all([
        this.prisma.customer.count({
          where: { merchantId },
        }),
        this.prisma.customer.count({
          where: {
            merchantId,
            createdAt: { gte: start, lte: end },
          },
        }),
        this.prisma.customer.count({
          where: {
            merchantId,
            isReturning: true,
            lastOrderDate: { gte: start, lte: end },
          },
        }),
        this.prisma.customer.findMany({
          where: { merchantId },
          orderBy: { totalSpent: 'desc' },
          take: 10,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            totalOrders: true,
            totalSpent: true,
            lifetimeValue: true,
          },
        }),
      ]);

    const returningRate =
      totalCustomers > 0 ? (returningCustomers / totalCustomers) * 100 : 0;

    return {
      totalCustomers,
      newCustomers,
      returningCustomers,
      returningRate: parseFloat(returningRate.toFixed(2)),
      topCustomers,
    };
  }

  private async getTopProducts(merchantId: string, date: Date, limit: number) {
    const products = await this.prisma.product.findMany({
      where: { merchantId },
      orderBy: { totalSales: 'desc' },
      take: limit,
      select: {
        id: true,
        title: true,
        totalSales: true,
        totalSold: true,
        inventoryCount: true,
        imageUrl: true,
      },
    });

    return products.map((p) => ({
      ...p,
      totalSales: p.totalSales.toNumber(),
    }));
  }

  async getLowestProducts(merchantId: string, limit: number = 10) {
    return this.prisma.product.findMany({
      where: { merchantId, status: 'ACTIVE' },
      orderBy: { totalSales: 'asc' },
      take: limit,
      select: {
        id: true,
        title: true,
        totalSales: true,
        totalSold: true,
        inventoryCount: true,
      },
    });
  }

  private async getConversionMetrics(merchantId: string, start: Date, end: Date) {
    const totalOrders = await this.prisma.order.count({
      where: {
        merchantId,
        createdAt: { gte: start, lte: end },
      },
    });

    const uniqueCustomers = await this.prisma.order.groupBy({
      by: ['customerId'],
      where: {
        merchantId,
        createdAt: { gte: start, lte: end },
        customerId: { not: null },
      },
    });

    return {
      totalOrders,
      uniqueCustomers: uniqueCustomers.length,
      rate: uniqueCustomers.length > 0
        ? parseFloat(((totalOrders / uniqueCustomers.length) * 100).toFixed(2))
        : 0,
    };
  }

  private async getGeographicData(merchantId: string, start: Date, end: Date) {
    const orders = await this.prisma.order.findMany({
      where: {
        merchantId,
        createdAt: { gte: start, lte: end },
        country: { not: null },
      },
      select: { country: true },
    });

    const countryMap = new Map<string, number>();
    for (const order of orders) {
      countryMap.set(order.country!, (countryMap.get(order.country!) || 0) + 1);
    }

    return Array.from(countryMap.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);
  }

  private aggregateByPeriod(
    orders: Array<{ totalPrice: any; createdAt: Date }>,
    start: Date,
    end: Date,
  ) {
    const diffDays = Math.ceil(
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDays <= 31) {
      return this.aggregateDaily(orders);
    } else if (diffDays <= 180) {
      return this.aggregateWeekly(orders);
    } else {
      return this.aggregateMonthly(orders);
    }
  }

  private aggregateDaily(orders: Array<{ totalPrice: any; createdAt: Date }>) {
    const map = new Map<string, number>();
    for (const order of orders) {
      const key = order.createdAt.toISOString().split('T')[0];
      map.set(key, (map.get(key) || 0) + order.totalPrice.toNumber());
    }
    return Array.from(map.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private aggregateWeekly(orders: Array<{ totalPrice: any; createdAt: Date }>) {
    const map = new Map<string, { revenue: number; count: number }>();
    for (const order of orders) {
      const d = new Date(order.createdAt);
      const weekStart = new Date(d.setDate(d.getDate() - d.getDay()));
      const key = weekStart.toISOString().split('T')[0];
      const existing = map.get(key) || { revenue: 0, count: 0 };
      existing.revenue += order.totalPrice.toNumber();
      existing.count++;
      map.set(key, existing);
    }
    return Array.from(map.entries())
      .map(([date, data]) => ({ date, revenue: data.revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private aggregateMonthly(orders: Array<{ totalPrice: any; createdAt: Date }>) {
    const map = new Map<string, number>();
    for (const order of orders) {
      const d = order.createdAt;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + order.totalPrice.toNumber());
    }
    return Array.from(map.entries())
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private async clearCache(merchantId: string) {
    const pattern = `${this.CACHE_PREFIX}*:${merchantId}:*`;
    await this.redis.clearPattern(pattern);
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    merchantId: string,
    params: {
      page?: number;
      limit?: number;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'totalSpent',
      sortOrder = 'desc',
    } = params;

    const where: any = { merchantId };

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.customer.count({ where }),
    ]);

    return {
      data: customers,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(merchantId: string, customerId: string) {
    return this.prisma.customer.findFirst({
      where: { id: customerId, merchantId },
      include: {
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            orderItems: { take: 5 },
          },
        },
      },
    });
  }

  async getLifetimeValue(merchantId: string) {
    const aggregation = await this.prisma.customer.aggregate({
      where: { merchantId },
      _avg: { lifetimeValue: true },
      _max: { lifetimeValue: true },
      _min: { lifetimeValue: true },
      _sum: { lifetimeValue: true },
    });

    const totalCustomers = await this.prisma.customer.count({
      where: { merchantId },
    });

    return {
      averageLifetimeValue: aggregation._avg.lifetimeValue?.toNumber() || 0,
      maxLifetimeValue: aggregation._max.lifetimeValue?.toNumber() || 0,
      minLifetimeValue: aggregation._min.lifetimeValue?.toNumber() || 0,
      totalLifetimeValue: aggregation._sum.lifetimeValue?.toNumber() || 0,
      totalCustomers,
    };
  }

  async getPurchaseFrequency(merchantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: {
        merchantId,
        totalOrders: { gt: 0 },
      },
      select: { totalOrders: true },
    });

    if (customers.length === 0) {
      return { averageFrequency: 0, distribution: [] };
    }

    const totalOrders = customers.reduce((sum, c) => sum + c.totalOrders, 0);
    const averageFrequency = totalOrders / customers.length;

    const distribution = this.calculateFrequencyDistribution(customers);

    return {
      averageFrequency: parseFloat(averageFrequency.toFixed(2)),
      distribution,
    };
  }

  private calculateFrequencyDistribution(
    customers: Array<{ totalOrders: number }>,
  ) {
    const buckets: Record<string, number> = {
      '1': 0,
      '2-3': 0,
      '4-5': 0,
      '6-10': 0,
      '11+': 0,
    };

    for (const c of customers) {
      if (c.totalOrders === 1) buckets['1']++;
      else if (c.totalOrders <= 3) buckets['2-3']++;
      else if (c.totalOrders <= 5) buckets['4-5']++;
      else if (c.totalOrders <= 10) buckets['6-10']++;
      else buckets['11+']++;
    }

    return Object.entries(buckets).map(([range, count]) => ({
      range,
      count,
      percentage: parseFloat(((count / customers.length) * 100).toFixed(2)),
    }));
  }

  async processCustomerCreate(merchantId: string, shopifyCustomer: any) {
    const customerId = shopifyCustomer.id.toString();

    await this.prisma.customer.upsert({
      where: { id: customerId },
      update: {
        email: shopifyCustomer.email,
        firstName: shopifyCustomer.firstName,
        lastName: shopifyCustomer.lastName,
        phone: shopifyCustomer.phone,
        city: shopifyCustomer.defaultAddress?.city,
        province: shopifyCustomer.defaultAddress?.province,
        country: shopifyCustomer.defaultAddress?.country,
        tags: shopifyCustomer.tags,
      },
      create: {
        id: customerId,
        merchantId,
        email: shopifyCustomer.email,
        firstName: shopifyCustomer.firstName,
        lastName: shopifyCustomer.lastName,
        phone: shopifyCustomer.phone,
        city: shopifyCustomer.defaultAddress?.city,
        province: shopifyCustomer.defaultAddress?.province,
        country: shopifyCustomer.defaultAddress?.country,
        tags: shopifyCustomer.tags,
      },
    });

    this.logger.log(`Customer ${customerId} processed for merchant ${merchantId}`);
  }
}

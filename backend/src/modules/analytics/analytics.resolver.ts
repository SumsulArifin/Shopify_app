import { Resolver, Query, Args, Int, ObjectType, Field } from '@nestjs/graphql';
import { AnalyticsService } from './analytics.service';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Resolver()
@UseGuards(JwtAuthGuard)
export class AnalyticsResolver {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Query(() => DashboardMetricsOutput)
  async dashboardMetrics(
    @CurrentUser() user: { sub: string },
    @Args('startDate', { nullable: true }) startDate?: string,
    @Args('endDate', { nullable: true }) endDate?: string,
  ) {
    return this.analyticsService.getDashboard(user.sub, { startDate, endDate });
  }

  @Query(() => [RevenuePoint])
  async revenueTrend(
    @CurrentUser() user: { sub: string },
    @Args('period', { defaultValue: '30days' }) period: string,
  ) {
    const endDate = new Date().toISOString().split('T')[0];
    const startDateMap: Record<string, string> = {
      '7days': new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
      '30days': new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
      '90days': new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0],
      '12months': new Date(Date.now() - 365 * 86400000).toISOString().split('T')[0],
    };
    const startDate = startDateMap[period] || startDateMap['30days'];
    return this.analyticsService.getRevenue(user.sub, { startDate, endDate });
  }

  @Query(() => OrderAnalyticsOutput)
  async orderAnalytics(
    @CurrentUser() user: { sub: string },
    @Args('startDate', { nullable: true }) startDate?: string,
    @Args('endDate', { nullable: true }) endDate?: string,
  ) {
    return this.analyticsService.getOrderAnalytics(user.sub, { startDate, endDate });
  }
}

@Resolver()
export class AnalyticsTypeDefs {}

@ObjectType()
class SummaryOutput {
  @Field() totalRevenue: number;
  @Field() totalOrders: number;
  @Field() averageOrderValue: number;
  @Field() newCustomers: number;
  @Field() returningCustomers: number;
  @Field() returningRate: number;
  @Field() conversionRate: number;
}

@ObjectType()
class RevenueDataPoint {
  @Field() date: string;
  @Field() revenue: number;
}

@ObjectType()
class OrdersOutput {
  @Field() total: number;
  @Field() fulfilled: number;
  @Field() pending: number;
  @Field() cancelled: number;
  @Field() refunded: number;
}

@ObjectType()
class TopCustomer {
  @Field() id: string;
  @Field(() => String, { nullable: true }) firstName: string | null;
  @Field(() => String, { nullable: true }) lastName: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field() totalOrders: number;
  @Field() totalSpent: number;
}

@ObjectType()
class CustomersOutput {
  @Field() totalCustomers: number;
  @Field() newCustomers: number;
  @Field() returningCustomers: number;
  @Field() returningRate: number;
  @Field(() => [TopCustomer]) topCustomers: TopCustomer[];
}

@ObjectType()
class ProductOutput {
  @Field() id: string;
  @Field() title: string;
  @Field() totalSales: number;
  @Field() totalSold: number;
  @Field() inventoryCount: number;
}

@ObjectType()
class ConversionOutput {
  @Field() totalOrders: number;
  @Field() uniqueCustomers: number;
  @Field() rate: number;
}

@ObjectType()
class GeographicPoint {
  @Field() country: string;
  @Field() count: number;
}

@ObjectType()
export class DashboardMetricsOutput {
  @Field(() => SummaryOutput) summary: SummaryOutput;
  @Field(() => [RevenueDataPoint]) revenue: RevenueDataPoint[];
  @Field(() => OrdersOutput) orders: OrdersOutput;
  @Field(() => CustomersOutput) customers: CustomersOutput;
  @Field(() => [ProductOutput]) products: ProductOutput[];
  @Field(() => ConversionOutput) conversion: ConversionOutput;
  @Field(() => [GeographicPoint]) geographic: GeographicPoint[];
}

@ObjectType()
export class RevenuePoint {
  @Field() date: string;
  @Field() revenue: number;
}

@ObjectType()
export class OrderAnalyticsOutput {
  @Field() total: number;
  @Field() fulfilled: number;
  @Field() pending: number;
  @Field() cancelled: number;
  @Field() refunded: number;
}

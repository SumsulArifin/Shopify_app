import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  private readonly logger = new Logger(AnalyticsController.name);

  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard metrics' })
  async getDashboard(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getDashboardMetrics(user.id, query);
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Get revenue metrics' })
  async getRevenue(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    const data = await this.analyticsService.getDashboardMetrics(
      user.id,
      query,
    );
    return data.revenue;
  }

  @Get('orders')
  @ApiOperation({ summary: 'Get order metrics' })
  async getOrders(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    const data = await this.analyticsService.getDashboardMetrics(
      user.id,
      query,
    );
    return data.orders;
  }

  @Get('customers')
  @ApiOperation({ summary: 'Get customer analytics' })
  async getCustomers(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    const data = await this.analyticsService.getDashboardMetrics(
      user.id,
      query,
    );
    return data.customers;
  }

  @Get('products/top')
  @ApiOperation({ summary: 'Get top selling products' })
  async getTopProducts(
    @CurrentUser() user: any,
    @Query('limit') limit: string,
  ) {
    const date = new Date();
    return this.analyticsService.getTopProducts(
      user.id,
      date,
      parseInt(limit) || 10,
    );
  }

  @Get('products/lowest')
  @ApiOperation({ summary: 'Get lowest selling products' })
  async getLowestProducts(
    @CurrentUser() user: any,
    @Query('limit') limit: string,
  ) {
    return this.analyticsService.getLowestProducts(user.id, parseInt(limit) || 10);
  }

  @Get('conversion')
  @ApiOperation({ summary: 'Get conversion metrics' })
  async getConversion(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    const data = await this.analyticsService.getDashboardMetrics(
      user.id,
      query,
    );
    return data.conversion;
  }

  @Get('geographic')
  @ApiOperation({ summary: 'Get geographic distribution' })
  async getGeographic(
    @CurrentUser() user: any,
    @Query() query: AnalyticsQueryDto,
  ) {
    const data = await this.analyticsService.getDashboardMetrics(
      user.id,
      query,
    );
    return data.geographic;
  }

  @Get('snapshot')
  @ApiOperation({ summary: 'Generate analytics snapshot' })
  async generateSnapshot(@CurrentUser() user: any) {
    const merchant = user;
    return this.analyticsService.generateDailySnapshot(merchant.id, merchant.shop);
  }
}

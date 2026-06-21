import { IsOptional, IsString, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum PeriodType {
  TODAY = 'today',
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year',
  CUSTOM = 'custom',
}

export class AnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Start date (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ enum: PeriodType, default: PeriodType.MONTH })
  @IsOptional()
  @IsEnum(PeriodType)
  period?: PeriodType;

  @ApiPropertyOptional({ description: 'Product ID filter' })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiPropertyOptional({ description: 'Customer ID filter' })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Order status filter' })
  @IsOptional()
  @IsString()
  orderStatus?: string;

  @ApiPropertyOptional({ description: 'Country filter' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Sales channel filter' })
  @IsOptional()
  @IsString()
  channel?: string;

  getStartDate(): Date {
    if (this.startDate) return new Date(this.startDate);
    const now = new Date();
    switch (this.period) {
      case PeriodType.TODAY:
        return new Date(now.setHours(0, 0, 0, 0));
      case PeriodType.WEEK:
        return new Date(now.setDate(now.getDate() - 7));
      case PeriodType.MONTH:
        return new Date(now.setMonth(now.getMonth() - 1));
      case PeriodType.YEAR:
        return new Date(now.setFullYear(now.getFullYear() - 1));
      default:
        return new Date(now.setMonth(now.getMonth() - 1));
    }
  }

  getEndDate(): Date {
    return this.endDate ? new Date(this.endDate) : new Date();
  }
}

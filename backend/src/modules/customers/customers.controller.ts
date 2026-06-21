import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Customers')
@ApiBearerAuth()
@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({ summary: 'Get all customers' })
  async findAll(
    @CurrentUser() user: any,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('search') search: string,
    @Query('sortBy') sortBy: string,
    @Query('sortOrder') sortOrder: 'asc' | 'desc',
  ) {
    return this.customersService.findAll(user.id, {
      page: parseInt(page) || 1,
      limit: Math.min(parseInt(limit) || 20, 100),
      search,
      sortBy,
      sortOrder,
    });
  }

  @Get('lifetime-value')
  @ApiOperation({ summary: 'Get customer lifetime value stats' })
  async getLifetimeValue(@CurrentUser() user: any) {
    return this.customersService.getLifetimeValue(user.id);
  }

  @Get('purchase-frequency')
  @ApiOperation({ summary: 'Get purchase frequency distribution' })
  async getPurchaseFrequency(@CurrentUser() user: any) {
    return this.customersService.getPurchaseFrequency(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  async findById(@CurrentUser() user: any, @Param('id') id: string) {
    return this.customersService.findById(user.id, id);
  }
}

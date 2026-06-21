import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ShopifyService } from './shopify.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Shopify')
@Controller('shopify')
@UseGuards(JwtAuthGuard)
export class ShopifyController {
  private readonly logger = new Logger(ShopifyController.name);

  constructor(private readonly shopifyService: ShopifyService) {}

  @Get('orders')
  @ApiOperation({ summary: 'Fetch orders from Shopify' })
  async getOrders(
    @CurrentUser() user: any,
    @Query('sinceId') sinceId: string,
  ) {
    return this.shopifyService.fetchAllOrders(user.shop, sinceId);
  }

  @Get('products')
  @ApiOperation({ summary: 'Fetch products from Shopify' })
  async getProducts(@CurrentUser() user: any) {
    const products = await this.shopifyService.adminApiQuery(user.shop, `
      query {
        products(first: 250) {
          edges {
            node {
              id
              title
              description
              vendor
              productType
              status
              totalInventory
              variants(first: 1) {
                edges {
                  node {
                    price
                    sku
                  }
                }
              }
              images(first: 1) {
                edges {
                  node {
                    url
                  }
                }
              }
            }
          }
        }
      }
    `);

    return products;
  }
}

import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ShopifyService {
  private readonly logger = new Logger(ShopifyService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly prisma: PrismaService,
  ) {}

  async getAccessToken(shop: string, code: string): Promise<string> {
    const apiKey = this.configService.get<string>('shopify.apiKey');
    const apiSecret = this.configService.get<string>('shopify.apiSecret');
    const appUrl = this.configService.get<string>('shopify.appUrl');

    const url = `https://${shop}/admin/oauth/access_token`;
    const body = {
      client_id: apiKey,
      client_secret: apiSecret,
      code,
    };

    try {
      const { data } = await firstValueFrom(
        this.httpService.post(url, body, {
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      this.logger.log(`Access token obtained for shop: ${shop}`);
      return data.access_token;
    } catch (error) {
      this.logger.error(`Failed to get access token for shop ${shop}`, error);
      throw new HttpException(
        'Failed to authenticate with Shopify',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  async adminApiQuery<T>(
    shop: string,
    query: string,
    variables?: Record<string, any>,
  ): Promise<T> {
    const merchant = await this.prisma.merchant.findUnique({ where: { shop } });
    if (!merchant) {
      throw new HttpException('Merchant not found', HttpStatus.NOT_FOUND);
    }

    const url = `https://${shop}/admin/api/${this.configService.get<string>('shopify.apiVersion')}/graphql.json`;

    try {
      const { data } = await firstValueFrom(
        this.httpService.post(
          url,
          { query, variables },
          {
            headers: {
              'X-Shopify-Access-Token': merchant.accessToken,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      if (data.errors) {
        this.logger.error(`GraphQL error for ${shop}: ${JSON.stringify(data.errors)}`);
        throw new HttpException(data.errors[0]?.message || 'Shopify API error', HttpStatus.BAD_REQUEST);
      }

      return data.data;
    } catch (error) {
      this.logger.error(`Shopify API query failed for ${shop}`, error);
      throw error;
    }
  }

  async restApiGet<T>(shop: string, endpoint: string): Promise<T> {
    const merchant = await this.prisma.merchant.findUnique({ where: { shop } });
    if (!merchant) {
      throw new HttpException('Merchant not found', HttpStatus.NOT_FOUND);
    }

    const url = `https://${shop}/admin/api/${this.configService.get<string>('shopify.apiVersion')}/${endpoint}.json`;

    try {
      const { data } = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            'X-Shopify-Access-Token': merchant.accessToken,
          },
        }),
      );
      return data;
    } catch (error) {
      this.logger.error(`Shopify REST API GET failed for ${shop}`, error);
      throw error;
    }
  }

  async verifyWebhook(hmac: string, body: string): Promise<boolean> {
    const secret = this.configService.get<string>('shopify.apiSecret');
    const crypto = await import('crypto');
    const calculatedHmac = crypto
      .createHmac('sha256', secret)
      .update(body, 'utf8')
      .digest('base64');

    return crypto.timingSafeEqual(
      Buffer.from(calculatedHmac),
      Buffer.from(hmac),
    );
  }

  async fetchAllOrders(shop: string, sinceId?: string) {
    let query = `
      query getOrders($first: Int!, $after: String) {
        orders(first: $first, after: $after) {
          edges {
            node {
              id
              name
              email
              currency
              subtotalPrice
              totalPrice
              totalDiscount
              totalTax
              shippingPrice
              financialStatus
              fulfillmentStatus
              cancelReason
              cancelledAt
              refunds {
                totalRefunded
              }
              customer {
                id
                email
                firstName
                lastName
              }
              shippingAddress {
                country
                province
                city
              }
              lineItems(first: 50) {
                edges {
                  node {
                    id
                    title
                    quantity
                    price
                    sku
                    vendor
                    product {
                      id
                      title
                    }
                  }
                }
              }
              createdAt
              processedAt
              sourceName
            }
          }
          pageInfo {
            hasNextPage
            endCursor
          }
        }
      }
    `;

    const result = await this.adminApiQuery<any>(shop, query, {
      first: 250,
      after: sinceId || null,
    });

    return result.orders;
  }
}

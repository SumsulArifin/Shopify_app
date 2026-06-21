import {
  Injectable,
  ExecutionContext,
  CanActivate,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class ShopifyAuthGuard implements CanActivate {
  private readonly logger = new Logger(ShopifyAuthGuard.name);

  constructor(private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const hmac = request.query.hmac as string;
    const shop = request.query.shop as string;

    if (!hmac || !shop) {
      this.logger.warn('Missing HMAC or shop parameter');
      throw new UnauthorizedException('Invalid Shopify request');
    }

    const secret = this.configService.get<string>('shopify.apiSecret');
    const queryString = Object.keys(request.query)
      .filter((key) => key !== 'hmac')
      .sort()
      .map((key) => `${key}=${request.query[key]}`)
      .join('&');

    const computedHmac = crypto
      .createHmac('sha256', secret)
      .update(queryString)
      .digest('hex');

    if (computedHmac !== hmac) {
      this.logger.warn(`HMAC validation failed for shop: ${shop}`);
      throw new UnauthorizedException('Invalid HMAC signature');
    }

    request.shop = shop;
    return true;
  }
}

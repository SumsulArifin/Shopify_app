import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import * as crypto from 'crypto';

@Injectable()
export class ShopifyStrategy extends PassportStrategy(Strategy, 'shopify') {
  private readonly logger = new Logger(ShopifyStrategy.name);

  constructor(private configService: ConfigService) {
    super({
      passReqToCallback: true,
      secretOrKeyProvider: (req: Request, rawJwtToken: string, done: any) => {
        done(null, configService.get<string>('shopify.apiSecret'));
      },
      jwtFromRequest: (req: Request) => {
        return req.query.hmac as string;
      },
      ignoreExpiration: true,
    });
  }

  async validate(req: Request, payload: any) {
    const { shop, hmac, code, timestamp } = req.query as Record<string, string>;

    if (!shop || !hmac) {
      throw new Error('Missing Shopify authentication parameters');
    }

    const secret = this.configService.get<string>('shopify.apiSecret');
    const sortedParams = Object.keys(req.query)
      .filter((key) => key !== 'hmac')
      .sort()
      .map((key) => `${key}=${req.query[key]}`)
      .join('&');

    const calculatedHmac = crypto
      .createHmac('sha256', secret)
      .update(sortedParams)
      .digest('hex');

    if (calculatedHmac !== hmac) {
      throw new Error('HMAC validation failed');
    }

    return {
      shop,
      code,
      timestamp,
      nonce: payload?.nonce,
    };
  }
}

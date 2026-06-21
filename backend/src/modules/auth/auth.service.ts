import {
  Injectable,
  UnauthorizedException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';
import { ShopifyService } from '../shopify/shopify.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly shopifyService: ShopifyService,
  ) {}

  getInstallUrl(shop: string): string {
    const apiKey = this.configService.get<string>('shopify.apiKey');
    const scopes = this.configService.get<string[]>('shopify.scopes');
    const appUrl = this.configService.get<string>('shopify.appUrl');

    if (!shop || !shop.endsWith('.myshopify.com')) {
      throw new UnauthorizedException('Invalid shop domain');
    }

    const redirectUri = `${appUrl}/api/auth/callback`;
    const installUrl = `https://${shop}/admin/oauth/authorize?client_id=${apiKey}&scope=${scopes.join(',')}&redirect_uri=${redirectUri}`;

    return installUrl;
  }

  async handleCallback(shop: string, code: string) {
    try {
      const accessToken = await this.shopifyService.getAccessToken(shop, code);

      const merchant = await this.prisma.merchant.upsert({
        where: { shop },
        update: {
          accessToken,
          isActive: true,
          uninstalledAt: null,
        },
        create: {
          shop,
          accessToken,
          scopes: this.configService.get<string[]>('shopify.scopes').join(','),
        },
      });

      const token = await this.generateJwtToken(merchant);
      const refreshToken = await this.generateRefreshToken(merchant.id);

      this.logger.log(`Merchant authenticated successfully: ${shop}`);

      return {
        redirectUrl: `https://${shop}/admin/apps/${this.configService.get<string>('shopify.apiKey')}`,
        token,
        refreshToken,
        merchantId: merchant.id,
      };
    } catch (error) {
      this.logger.error(`OAuth callback failed for shop ${shop}`, error);
      throw new InternalServerErrorException('Authentication failed');
    }
  }

  async exchangeToken(shop: string, code: string) {
    const result = await this.handleCallback(shop, code);
    return {
      accessToken: result.token,
      refreshToken: result.refreshToken,
      merchantId: result.merchantId,
    };
  }

  async generateJwtToken(merchant: { id: string; shop: string }): Promise<string> {
    const payload = {
      sub: merchant.id,
      shop: merchant.shop,
      iat: Math.floor(Date.now() / 1000),
    };

    return this.jwtService.sign(payload);
  }

  async generateRefreshToken(merchantId: string): Promise<string> {
    const { nanoid } = await import('nanoid');
    const token = nanoid(64);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        token,
        merchantId,
        expiresAt,
      },
    });

    return token;
  }

  async refreshToken(refreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { merchant: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const token = await this.generateJwtToken(stored.merchant);
    const newRefreshToken = await this.generateRefreshToken(stored.merchantId);

    await this.prisma.refreshToken.delete({
      where: { id: stored.id },
    });

    return {
      accessToken: token,
      refreshToken: newRefreshToken,
    };
  }

  async logout(merchantId: string, refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({
      where: {
        merchantId,
        token: refreshToken,
      },
    });
  }

  async verifyShopToken(shop: string, token: string) {
    try {
      const payload = this.jwtService.verify(token);
      return { valid: payload.shop === shop };
    } catch {
      return { valid: false };
    }
  }

  async generateDevToken(shop: string) {
    const merchant = await this.prisma.merchant.findUnique({ where: { shop } });
    if (!merchant) {
      throw new UnauthorizedException(`Merchant not found: ${shop}. Run seed first.`);
    }
    const token = await this.generateJwtToken(merchant);
    const refreshToken = await this.generateRefreshToken(merchant.id);
    return { accessToken: token, refreshToken, merchantId: merchant.id, shop };
  }
}

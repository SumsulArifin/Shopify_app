import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  Query,
  Body,
  UseGuards,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { Public } from '../../common/decorators/public.decorator';
import { Shop } from '../../common/decorators/shop.decorator';
import { ShopifyAuthGuard } from '../../common/guards/shopify-auth.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Public()
  @Get('install')
  @ApiOperation({ summary: 'Install Shopify App' })
  @ApiQuery({ name: 'shop', required: true, description: 'Shopify shop domain' })
  async install(@Query('shop') shop: string, @Res() res: Response) {
    this.logger.log(`App installation initiated for shop: ${shop}`);
    const installUrl = await this.authService.getInstallUrl(shop);
    return res.redirect(installUrl);
  }

  @Public()
  @Get('callback')
  @UseGuards(ShopifyAuthGuard)
  @ApiOperation({ summary: 'OAuth Callback' })
  async callback(
    @Query('shop') shop: string,
    @Query('code') code: string,
    @Query('timestamp') timestamp: string,
    @Res() res: Response,
  ) {
    this.logger.log(`OAuth callback received for shop: ${shop}`);
    const result = await this.authService.handleCallback(shop, code);
    return res.redirect(`${result.redirectUrl}?token=${result.token}`);
  }

  @Public()
  @Get('token')
  @ApiOperation({ summary: 'Exchange code for JWT' })
  async exchangeToken(
    @Query('shop') shop: string,
    @Query('code') code: string,
  ) {
    return this.authService.exchangeToken(shop, code);
  }

  @UseGuards(JwtAuthGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh JWT token' })
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout and invalidate session' })
  async logout(@Req() req: Request, @Body('refreshToken') refreshToken: string) {
    const user = req.user as any;
    await this.authService.logout(user.merchantId, refreshToken);
    return { message: 'Logged out successfully' };
  }

  @Public()
  @Get('verify')
  @ApiOperation({ summary: 'Verify shop ownership' })
  async verifyShop(@Query('shop') shop: string, @Query('token') token: string) {
    return this.authService.verifyShopToken(shop, token);
  }

  @Public()
  @Get('dev-token')
  @ApiOperation({ summary: 'Dev: get JWT token for seeded merchant' })
  async devToken(@Query('shop') shop?: string) {
    return this.authService.generateDevToken(shop || 'test-store.myshopify.com');
  }
}

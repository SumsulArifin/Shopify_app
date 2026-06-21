import {
  Controller,
  Post,
  Headers,
  Req,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Request } from 'express';
import { WebhookService } from './webhook.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Webhooks')
@Controller('webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(private readonly webhookService: WebhookService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiExcludeEndpoint()
  async handleWebhook(
    @Headers('x-shopify-hmac-sha256') hmac: string,
    @Headers('x-shopify-topic') topic: string,
    @Headers('x-shopify-shop-domain') shop: string,
    @Req() req: Request,
  ) {
    const rawBody = (req as any).rawBody;

    if (!hmac || !topic || !shop) {
      this.logger.warn('Missing webhook headers');
      return { received: false };
    }

    const isValid = await this.webhookService.verifyWebhook(hmac, rawBody);

    if (!isValid) {
      this.logger.warn(`Invalid webhook HMAC for topic ${topic} from ${shop}`);
      return { received: false };
    }

    await this.webhookService.processWebhook(topic, shop, req.body);

    return { received: true };
  }
}

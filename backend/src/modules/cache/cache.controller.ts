import {
  Controller,
  Get,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CacheService } from './cache.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Cache')
@ApiBearerAuth()
@Controller('cache')
@UseGuards(JwtAuthGuard)
export class CacheController {
  constructor(private readonly cacheService: CacheService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get cache statistics' })
  async getStats() {
    return this.cacheService.getCacheStats();
  }

  @Get('keys')
  @ApiOperation({ summary: 'Get cache keys' })
  async getKeys(@Query('pattern') pattern: string) {
    return this.cacheService.getCacheKeys(pattern);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear cache' })
  async clearCache(@Query('pattern') pattern: string) {
    await this.cacheService.clearCache(pattern);
    return { message: 'Cache cleared' };
  }
}

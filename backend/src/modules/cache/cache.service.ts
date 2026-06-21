import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(private readonly redis: RedisService) {}

  async getCacheStats() {
    return this.redis.getStats();
  }

  async clearCache(pattern?: string) {
    if (pattern) {
      await this.redis.clearPattern(pattern);
    } else {
      await this.redis.flushAll();
    }
    this.logger.log(`Cache cleared${pattern ? ` (pattern: ${pattern})` : ''}`);
  }

  async getCacheKeys(pattern: string = '*') {
    return this.redis.keys(pattern);
  }
}

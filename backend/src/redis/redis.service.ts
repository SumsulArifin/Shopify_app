import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: RedisClientType;
  private isConnected = false;

  constructor(private configService: ConfigService) {
    this.initialize();
  }

  private async initialize() {
    const url = this.configService.get<string>('redis.url');

    if (!url) {
      this.logger.warn('Redis URL not configured - caching disabled');
      return;
    }

    this.client = createClient({
      url,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            this.logger.error('Max Redis reconnection attempts reached');
            return new Error('Max reconnection attempts');
          }
          return Math.min(retries * 100, 3000);
        },
      },
    });

    this.client.on('connect', () => {
      this.isConnected = true;
      this.logger.log('Connected to Redis');
    });

    this.client.on('error', (error) => {
      this.isConnected = false;
      this.logger.error('Redis connection error', error);
    });

    this.client.on('end', () => {
      this.isConnected = false;
      this.logger.warn('Redis connection ended');
    });

    try {
      await this.client.connect();
    } catch (error) {
      this.logger.error('Failed to connect to Redis', error);
    }
  }

  async get<T = any>(key: string): Promise<T | null> {
    if (!this.isConnected) return null;
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      this.logger.error(`Redis GET failed for key ${key}`, error);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.isConnected) return;
    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await this.client.setEx(key, ttl, serialized);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (error) {
      this.logger.error(`Redis SET failed for key ${key}`, error);
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.isConnected) return;
    try {
      await this.client.del(key);
    } catch (error) {
      this.logger.error(`Redis DEL failed for key ${key}`, error);
    }
  }

  async clearPattern(pattern: string): Promise<void> {
    if (!this.isConnected) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(keys);
        this.logger.log(`Cleared ${keys.length} keys matching pattern: ${pattern}`);
      }
    } catch (error) {
      this.logger.error(`Redis clearPattern failed for ${pattern}`, error);
    }
  }

  async flushAll(): Promise<void> {
    if (!this.isConnected) return;
    try {
      await this.client.flushAll();
      this.logger.log('Redis cache flushed');
    } catch (error) {
      this.logger.error('Redis flushAll failed', error);
    }
  }

  async keys(pattern: string): Promise<string[]> {
    if (!this.isConnected) return [];
    try {
      return await this.client.keys(pattern);
    } catch (error) {
      this.logger.error(`Redis KEYS failed for pattern ${pattern}`, error);
      return [];
    }
  }

  async getStats(): Promise<any> {
    if (!this.isConnected) {
      return { status: 'disconnected' };
    }
    try {
      const info = await this.client.info();
      const stats: Record<string, string> = {};
      info.split('\r\n').forEach((line) => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          if (key) stats[key.trim()] = value?.trim() || '';
        }
      });
      return {
        status: 'connected',
        uptimeInSeconds: stats['uptime_in_seconds'],
        usedMemory: stats['used_memory_human'],
        totalConnectionsReceived: stats['total_connections_received'],
        totalCommandsProcessed: stats['total_commands_processed'],
        keyspaceHits: stats['keyspace_hits'],
        keyspaceMisses: stats['keyspace_misses'],
        hitRate: this.calculateHitRate(stats),
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  }

  private calculateHitRate(stats: Record<string, string>): string {
    const hits = parseInt(stats['keyspace_hits'] || '0');
    const misses = parseInt(stats['keyspace_misses'] || '0');
    const total = hits + misses;
    if (total === 0) return '0%';
    return `${((hits / total) * 100).toFixed(2)}%`;
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
      this.logger.log('Redis connection closed');
    }
  }
}

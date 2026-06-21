import { Module, MiddlewareConsumer, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { TerminusModule } from '@nestjs/terminus';
import { CacheModule } from '@nestjs/cache-manager';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { redisStore } from 'cache-manager-redis-yet';

import { PrismaModule } from './database/prisma.module';
import { RedisModule } from './redis/redis.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { ShopifyModule } from './modules/shopify/shopify.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { CustomersModule } from './modules/customers/customers.module';
import { WebhookModule } from './modules/webhook/webhook.module';
import { CacheModule as AppCacheModule } from './modules/cache/cache.module';

import { CsrfMiddleware } from './common/middleware/csrf.middleware';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

import appConfig from './config/app.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
      envFilePath: ['.env', '.env.local'],
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ([
        {
          ttl: config.get<number>('THROTTLE_TTL', 60),
          limit: config.get<number>('THROTTLE_LIMIT', 30),
        },
      ]),
    }),

    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const url = config.get<string>('REDIS_URL');
        const ttl = config.get<number>('CACHE_TTL', 300);
        try {
          if (url) {
            const store = await redisStore({
              url,
              socket: { connectTimeout: 3000, reconnectStrategy: () => false },
            });
            return { store, ttl };
          }
        } catch {
          // Redis unavailable - fall back to in-memory cache
        }
        return { ttl };
      },
    }),

    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
        sortSchema: true,
        playground: config.get<string>('NODE_ENV') !== 'production',
        introspection: config.get<string>('NODE_ENV') !== 'production',
        context: ({ req, res }) => ({ req, res }),
        formatError: (error) => ({
          message: error.message,
          code: error.extensions?.code,
          status: error.extensions?.status,
          path: error.path,
        }),
      }),
    }),

    ScheduleModule.forRoot(),
    TerminusModule,

    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    ShopifyModule,
    AnalyticsModule,
    OrdersModule,
    ProductsModule,
    CustomersModule,
    WebhookModule,
    AppCacheModule,
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(LoggerMiddleware)
      .forRoutes('*')
      .apply(CsrfMiddleware)
      .forRoutes({ path: 'api/*', method: RequestMethod.POST });
  }
}

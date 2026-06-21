export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),

  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL || undefined,
    ttl: parseInt(process.env.CACHE_TTL || '300', 10),
  },

  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecret: process.env.SHOPIFY_API_SECRET,
    scopes: process.env.SHOPIFY_SCOPES?.split(',') || [
      'read_orders',
      'write_orders',
      'read_products',
      'read_customers',
    ],
    apiVersion: process.env.SHOPIFY_API_VERSION || '2024-01',
    appUrl: process.env.APP_URL || 'https://yourdomain.com',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production',
    expiration: parseInt(process.env.JWT_EXPIRATION || '3600', 10),
  },

  sentry: {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT || 'development',
    tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
  },

  cors: {
    origin: process.env.CORS_ORIGIN || 'https://*.myshopify.com',
  },

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || '30', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
    json: process.env.NODE_ENV === 'production',
  },
});

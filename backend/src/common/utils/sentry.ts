import { INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';

export function setupSentry(app: INestApplication, configService: ConfigService) {
  const dsn = configService.get<string>('sentry.dsn');
  const environment = configService.get<string>('sentry.environment');

  if (!dsn) {
    Logger.warn('Sentry DSN not configured - skipping Sentry initialization');
    return;
  }

  Sentry.init({
    dsn,
    environment,
    tracesSampleRate: configService.get<number>('sentry.tracesSampleRate', 0.1),
    profilesSampleRate: 0.1,
    integrations: [
      new Sentry.Integrations.Http({ tracing: true }),
      new Sentry.Integrations.Express({ app: app.getHttpAdapter().getInstance() }),
    ],
    beforeSend(event) {
      if (event.request?.data) {
        const sensitiveFields = ['password', 'accessToken', 'secret', 'authorization'];
        for (const field of sensitiveFields) {
          if (event.request.data[field]) {
            event.request.data[field] = '[REDACTED]';
          }
        }
      }
      return event;
    },
  });

  Logger.log('Sentry initialized successfully');
}

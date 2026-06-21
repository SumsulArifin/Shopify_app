import { Injectable, NestMiddleware, ForbiddenException, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { doubleCsrf } from 'csrf-csrf';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CsrfMiddleware.name);
  private csrfProtection: ReturnType<typeof doubleCsrf>;

  constructor(private configService: ConfigService) {
    this.csrfProtection = doubleCsrf({
      getSecret: () => configService.get<string>('CSRF_SECRET', 'csrf-secret-change-me'),
      cookieName: 'csrf-token',
      cookieOptions: {
        httpOnly: true,
        sameSite: 'lax',
        secure: configService.get<string>('NODE_ENV') === 'production',
        path: '/',
      },
      size: 64,
      ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
    });
  }

  use(req: Request, res: Response, next: NextFunction) {
    const csrfError = this.csrfProtection.doubleCsrfProtection(req, res, () => {});

    if (csrfError) {
      this.logger.warn(`CSRF validation failed for ${req.ip}`);
      throw new ForbiddenException('CSRF token validation failed');
    }

    next();
  }
}

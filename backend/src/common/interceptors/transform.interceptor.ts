import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        const responseData: ApiResponse<T> = {
          success: true,
          data: data?.data !== undefined ? data.data : data,
          timestamp: new Date().toISOString(),
        };

        if (data?.meta) {
          responseData.meta = data.meta;
        }

        response.status(data?.statusCode || response.statusCode);

        return responseData;
      }),
    );
  }
}

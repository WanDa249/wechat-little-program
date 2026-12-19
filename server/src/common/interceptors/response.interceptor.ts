import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { map, Observable } from "rxjs";

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, { code: number; message: string; data: T }> {
    intercept(context: ExecutionContext, next: CallHandler): Observable<{ code: number; message: string; data: T }> {
        const response = context.switchToHttp().getResponse<{ statusCode: number }>();
        return next.handle().pipe(
            map((data) => ({
                code: response.statusCode ?? 200,
                message: "ok",
                data
            }))
        );
    }
}

import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export interface CurrentUserPayload {
    userId: string;
    role: string;
    openId?: string;
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: CurrentUserPayload }>();
    return request.user;
});

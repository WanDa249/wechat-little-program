import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(configService: ConfigService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>("jwt.accessSecret") ?? "access-secret"
        });
    }

    validate(payload: { sub: string; role: string; openId?: string }) {
        return {
            userId: payload.sub,
            role: payload.role,
            openId: payload.openId
        };
    }
}

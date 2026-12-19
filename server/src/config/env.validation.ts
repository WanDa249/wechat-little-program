import { IsNotEmpty, IsOptional, IsString } from "class-validator";

class EnvVars {
    @IsOptional()
    @IsString()
    APP_PORT?: string;

    @IsOptional()
    @IsString()
    CORS_ORIGIN?: string;

    @IsNotEmpty()
    @IsString()
    JWT_ACCESS_SECRET!: string;

    @IsNotEmpty()
    @IsString()
    JWT_REFRESH_SECRET!: string;

    @IsOptional()
    @IsString()
    JWT_ACCESS_EXPIRES?: string;

    @IsOptional()
    @IsString()
    JWT_REFRESH_EXPIRES?: string;

    @IsOptional()
    @IsString()
    STORE_FILE?: string;

    @IsOptional()
    @IsString()
    DATABASE_URL?: string;

    @IsOptional()
    @IsString()
    REDIS_URL?: string;

    @IsOptional()
    @IsString()
    ENABLE_SWAGGER?: string;

    @IsOptional()
    @IsString()
    THROTTLE_TTL?: string;

    @IsOptional()
    @IsString()
    THROTTLE_LIMIT?: string;
}

export const validate = (config: Record<string, unknown>) => {
    const isProd = String(config.NODE_ENV ?? "development") === "production";
    const accessSecret = String(config.JWT_ACCESS_SECRET ?? "").trim();
    const refreshSecret = String(config.JWT_REFRESH_SECRET ?? "").trim();

    if (isProd) {
        if (!accessSecret || accessSecret === "access-secret" || accessSecret.length < 16) {
            throw new Error("Production requires a strong JWT_ACCESS_SECRET (>= 16 chars)");
        }
        if (!refreshSecret || refreshSecret === "refresh-secret" || refreshSecret.length < 16) {
            throw new Error("Production requires a strong JWT_REFRESH_SECRET (>= 16 chars)");
        }
    } else {
        if (!accessSecret) {
            config.JWT_ACCESS_SECRET = "access-secret";
        }
        if (!refreshSecret) {
            config.JWT_REFRESH_SECRET = "refresh-secret";
        }
    }
    if (!config.THROTTLE_TTL) {
        config.THROTTLE_TTL = "60";
    }
    if (!config.THROTTLE_LIMIT) {
        config.THROTTLE_LIMIT = "120";
    }
    return config as unknown as EnvVars;
};

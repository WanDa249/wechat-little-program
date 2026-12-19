export default () => ({
    app: {
        port: Number(process.env.APP_PORT ?? 3200),
        corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",
        env: process.env.NODE_ENV ?? "development"
    },
    jwt: {
        accessSecret: process.env.JWT_ACCESS_SECRET ?? "access-secret",
        refreshSecret: process.env.JWT_REFRESH_SECRET ?? "refresh-secret",
        accessExpires: process.env.JWT_ACCESS_EXPIRES ?? "2h",
        refreshExpires: process.env.JWT_REFRESH_EXPIRES ?? "7d"
    },
    store: {
        file: process.env.STORE_FILE ?? "./data/store.json"
    },
    database: {
        url: process.env.DATABASE_URL ?? ""
    },
    redis: {
        url: process.env.REDIS_URL ?? ""
    },
    docs: {
        enabled: process.env.ENABLE_SWAGGER !== undefined
            ? String(process.env.ENABLE_SWAGGER) === "true"
            : (process.env.NODE_ENV ?? "development") !== "production"
    },
    throttle: {
        ttl: Number(process.env.THROTTLE_TTL ?? 60),
        limit: Number(process.env.THROTTLE_LIMIT ?? 120)
    },
    wechat: {
        appId: process.env.WECHAT_APPID ?? "",
        secret: process.env.WECHAT_SECRET ?? "",
        allowMockLogin: process.env.ALLOW_WECHAT_MOCK_LOGIN !== undefined
            ? String(process.env.ALLOW_WECHAT_MOCK_LOGIN) === "true"
            : (process.env.NODE_ENV ?? "development") !== "production"
    }
});

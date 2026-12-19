# Wechat Little Program Server

NestJS backend for the campus activity mini-program.

Production baseline is now prepared with Prisma/MySQL/Redis infrastructure,
security middlewares, throttling, and health probes.

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env
```

3. (Optional) initialize local file-store demo data:

```bash
npm run seed
```

4. Start dev server:

```bash
npm run start:dev
```

5. Open Swagger docs in local:

```bash
http://localhost:3200/docs
```

Server default url: `http://localhost:3200/api`

## Key APIs

- `GET /api/health`
- `POST /api/auth/login/wechat`
- `GET /api/auth/me`
- `GET /api/activities`
- `GET /api/messages`
- `POST /api/publish/activities`
- `POST /api/review/:taskId/approve`

## Production Setup

Use MySQL + Redis + Prisma:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run build
docker compose up -d --build
```

Detailed guide: see `生产部署说明.md`.

## Health Checks

- `GET /api/health`
- `GET /api/health/db`
- `GET /api/health/redis`
- `GET /api/health/store`

## Testing

```bash
npm run test:e2e
```

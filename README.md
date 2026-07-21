# Calfour Backend

NestJS + MySQL API for the Calfour custom T-shirt frontend.

## Setup (local)

1. Copy `.env.example` to `.env` and set MySQL credentials
2. Ensure database `calfourdb` exists in MySQL
3. Install and run:

```bash
npm install
npm run start:dev
```

API base: `http://localhost:3000/calfour`  
Health: `http://localhost:3000/calfour/health`  
Uploads: `http://localhost:3000/uploads/...`

## Production (Hostinger — api.calfour.com)

See **[DEPLOY.md](./DEPLOY.md)** for full Hostinger VPS steps.

Quick reference:

```bash
cp .env.production.example .env   # on the server
npm ci && npm run build
pm2 start ecosystem.config.cjs
```

Production env highlights:

```env
NODE_ENV=production
PUBLIC_API_URL=https://api.calfour.com
PUBLIC_APP_URL=https://calfour.com
CORS_ORIGINS=https://calfour.com,https://www.calfour.com
DB_SYNC=false
JWT_SECRET=<long-random-secret>
```

## Default admin

- Email: `admin@calfour.com`
- Password: `admin123` (change in production)

## Order confirmation emails

After checkout, customers receive an order summary from **`info@calfour.com`**.

Hostinger SMTP example:

```env
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=info@calfour.com
SMTP_PASS=your_mailbox_password
MAIL_FROM=info@calfour.com
MAIL_FROM_NAME=Calfour
PUBLIC_APP_URL=https://calfour.com
```

## Main endpoints

| Method | Path | Auth |
|--------|------|------|
| GET | `/calfour/health` | Public |
| POST | `/calfour/auth/login` | Public |
| GET/PATCH | `/calfour/auth/me` | User |
| POST | `/calfour/orders` | Public (optional Bearer) |
| POST | `/calfour/orders/track` | Public |
| GET | `/calfour/orders/me` | Customer |
| GET | `/calfour/orders` | Admin |
| GET/PATCH/DELETE | `/calfour/orders/:id` | Admin (GET also owner) |

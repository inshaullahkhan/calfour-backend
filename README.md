# Calfour Backend

NestJS + MySQL API for the Calfour custom T-shirt frontend.

## Setup

1. Copy `.env.example` to `.env` and set MySQL credentials
2. Ensure database `calfourdb` exists in MySQL
3. Install and run:

```bash
npm install
npm run start:dev
```

API base: `http://localhost:3000/calfour`  
Uploads: `http://localhost:3000/uploads/...`

## Default admin

- Email: `admin@calfour.com`
- Password: `admin123`

(Override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`)

## Main endpoints

| Method | Path | Auth |
|--------|------|------|
| POST | `/calfour/auth/login` | Public |
| GET/PATCH | `/calfour/auth/me` | User |
| POST | `/calfour/orders` | Public (optional Bearer) |
| POST | `/calfour/orders/track` | Public |
| GET | `/calfour/orders/me` | Customer |
| GET | `/calfour/orders` | Admin |
| GET/PATCH/DELETE | `/calfour/orders/:id` | Admin (GET also owner) |

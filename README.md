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

## Order confirmation emails

After checkout, customers receive an order summary at their checkout email, sent from **`info@calfour.com`**.

Set these in `.env` (emails are skipped until SMTP is configured):

```env
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=info@calfour.com
SMTP_PASS=your_mailbox_password
MAIL_FROM=info@calfour.com
MAIL_FROM_NAME=Calfour
PUBLIC_APP_URL=https://your-frontend-domain.com
```

`PUBLIC_APP_URL` is used for the “Track your order” link in the email.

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

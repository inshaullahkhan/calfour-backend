# Deploy Calfour API on Hostinger VPS

Production API URL: **https://api.calfour.com**

## 1. Hostinger setup

1. Use a **Hostinger VPS** (NestJS needs a always-on Node process).
2. In **hPanel → Domains → DNS**, add an **A record**:
   - Name: `api`
   - Points to: your VPS IP
3. Enable **SSL** for `api.calfour.com` (Let’s Encrypt in hPanel or Certbot on the VPS).

## 2. Server packages

SSH into the VPS, then install:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt update
sudo apt install -y nodejs nginx mysql-server git
sudo npm install -g pm2
```

## 3. MySQL

```bash
sudo mysql
```

```sql
CREATE DATABASE calfourdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'calfour_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON calfourdb.* TO 'calfour_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

## 4. Clone and configure the API

```bash
cd /var/www
sudo git clone https://github.com/inshaullahkhan/calfour-backend.git
sudo chown -R $USER:$USER calfour-backend
cd calfour-backend
cp .env.production.example .env
nano .env
```

Set at minimum:

| Variable | Example |
|----------|---------|
| `NODE_ENV` | `production` |
| `PUBLIC_API_URL` | `https://api.calfour.com` |
| `PUBLIC_APP_URL` | `https://calfour.com` |
| `CORS_ORIGINS` | `https://calfour.com,https://www.calfour.com` |
| `DB_*` | your MySQL credentials |
| `JWT_SECRET` | long random string |
| `ADMIN_PASSWORD` | strong password (not `admin123`) |
| `SMTP_*` | Hostinger mailbox for `info@calfour.com` |

**First deploy only:** set `DB_SYNC=true` to create tables, then set back to `false` and restart.

## 5. Build and start with PM2

```bash
npm ci
npm run build
mkdir -p uploads/orders
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Check health:

```bash
curl https://api.calfour.com/calfour/health
```

Expected: `{"status":"ok","service":"calfour-api",...}`

## 6. Nginx reverse proxy

```bash
sudo cp deploy/hostinger/nginx-api.calfour.com.conf /etc/nginx/sites-available/api.calfour.com
sudo ln -sf /etc/nginx/sites-available/api.calfour.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Adjust SSL certificate paths if Certbot created different files.

## 7. Frontend connection

Build the frontend with:

```env
VITE_API_BASE_URL=https://api.calfour.com/calfour
```

Order images use full URLs like `https://api.calfour.com/uploads/...`.

## 8. Updates (after pushing to GitHub)

```bash
cd /var/www/calfour-backend
git pull
npm ci
npm run build
pm2 restart calfour-api
```

## 9. Production checklist

- [ ] `NODE_ENV=production`
- [ ] Strong `JWT_SECRET` and `ADMIN_PASSWORD`
- [ ] `DB_SYNC=false` after first deploy
- [ ] SSL on `api.calfour.com`
- [ ] PM2 running and saved (`pm2 status`)
- [ ] `uploads/` folder exists and is backed up
- [ ] SMTP tested with a real order
- [ ] Health endpoint returns OK

## Troubleshooting

| Issue | Fix |
|-------|-----|
| 502 Bad Gateway | `pm2 logs calfour-api` — app not running or wrong port |
| CORS errors | Check `CORS_ORIGINS` includes your frontend URL |
| DB connection failed | Verify MySQL user, password, and `DB_HOST` |
| Emails not sent | Check SMTP vars; Hostinger uses `smtp.hostinger.com:587` |
| Missing tables | Temporarily set `DB_SYNC=true`, restart once, then disable |

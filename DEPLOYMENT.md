# CRAFYOR Production Deployment & Admin Setup Guide

## 1. Environment Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Generate 32-byte hex secrets for production:
   ```bash
   openssl rand -hex 32   # AUTH_SECRET
   openssl rand -hex 32   # ADMIN_TOTP_ENCRYPTION_KEY
   ```
3. Set `DATABASE_URL`:
   - **Production PostgreSQL** (Supabase, Neon, AWS RDS, or `docker-compose.yml`):
     `DATABASE_URL="postgresql://user:password@host:5432/crafyor?sslmode=require"`
   - **Local zero-server PostgreSQL (PGlite)**:
     `DATABASE_URL="pglite://./data/crafyor-pg"`
4. Configure **Razorpay** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`):
   - Add webhook endpoint `https://your-domain.com/api/checkout/webhook` subscribed to `payment.captured` and `payment.failed`.
   - If Razorpay keys are omitted, Cash on Delivery (COD) remains operational while UPI/Card returns a configuration notice.
5. Configure **SMTP** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) for email verification, OTP sign-in, password reset, and order/dispatch notifications. (In non-production dev without SMTP, emails log to `data/mail-outbox.log`.)

---

## 2. Database Migration, Seeding & Backups
Run schema migrations and seed the initial launch catalogue (`Desk Mats` + `Mouse Pads`, `CRAFYOR Blueprint` + `CRAFYOR Glide`, coupons, CMS settings, and initial admin user):

```bash
npm run db:migrate
npm run db:seed
```

Export a JSON snapshot backup to `backups/` anytime (or via cron):
```bash
npm run db:backup
```
For managed PostgreSQL in production, pair with automated `pg_dump` snapshots.

---

## 3. Admin Panel & Mandatory 2FA Setup (`/admin`)
1. Navigate to `https://your-domain.com/admin/login`.
2. Sign in using `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` from `.env` (change the default password immediately in production).
3. Open **2FA & Audit Logs** inside `/admin` and click **Setup Authenticator App**.
4. Scan the QR code using Google Authenticator, 1Password, or Authy, enter the 6-digit code, and store the 8 generated one-time backup codes securely.
5. Subsequent staff logins at `/admin/login` will require both password and 2FA verification.

### Staff Roles
- `admin`: Full access (products, orders, refunds, coupons, users/roles, CMS/SEO, audit logs, 2FA).
- `manager`: Products, inventory/SKUs, orders, shipping updates, refunds, coupons.
- `editor`: Homepage CMS, announcement banner, categories, and SEO metadata.

---

## 4. Verification & Production Start
```bash
npm test
npm run lint
npm run build
npm run start
```

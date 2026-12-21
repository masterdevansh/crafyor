# CRAFYOR — Craft Your Space.

Production-ready, full-stack e-commerce platform for **CRAFYOR**, an Indian workspace accessories brand designed in Rajkot, Gujarat. Built with Next.js App Router, TypeScript, Tailwind CSS, Drizzle ORM, and PostgreSQL.

---

## Launch Catalogue

Currently configured for a focused two-product launch while remaining schema-ready for future workspace categories:

- **Desk Mats — CRAFYOR Blueprint (Writable Desk Mat)**
  - Finishes: `Blueprint Blue` (`#1B3B6F`) and `Drafting Green` (`#214232`)
  - Design: Crisp white millimeter/centimeter ruler markings along all four edges with an uncluttered, dry-erase writable blank centre
  - Sizes: `800 × 330 mm` (`₹3,490`) and `900 × 400 mm` (`₹3,990`)
- **Mouse Pads — CRAFYOR Glide (Mouse Pad)**
  - Finishes: `Carbon Black` (`#181818`) and `Graphite Grey` (`#696969`)
  - Sizes: `320 × 270 mm` (`₹1,890`) and `420 × 340 mm` (`₹2,290`)

---

## Features

### Storefront & Customer Experience
- **Editorial Design System**: Warm Ivory (`#F8F6F2`), Carbon Black (`#181818`), Burnt Orange (`#DF500D`), Pure White (`#FFFFFF`), and Graphite Grey (`#696969`) paired with `Instrument Serif`, `Manrope`, and `IBM Plex Mono`.
- **Interactive Product Experiences**:
  - Live HTML5 Canvas write-and-erase demonstration and Mouse Glide coordinate tracking on the Blueprint Desk Mat showcase
  - Interactive **Build Your Setup** hotspot configurator (`/build-your-setup`)
  - Drag/slider studio angle viewer on individual product pages (`/products/[slug]`)
  - Persona workspace inspiration setups (`Designers`, `Developers`, `Gamers`, `Students`) with one-click setup drawer
- **Customer Accounts & Authentication**:
  - Centered authentication popup modal (`max-w-[460px]`) supporting Sign In, Create Account, 6-digit OTP email verification, and 6-digit OTP password recovery
  - Customer dashboard (`/account`) with profile editing, saved Indian addresses, wishlist sync, and order history
- **Checkout, Payments & Tracking**:
  - Server-side price, stock, and coupon validation (`CRAFT10`, `STUDIO500`, `WELCOME15`)
  - **Razorpay** integration (UPI & Cards) with HMAC-SHA256 signature + webhook verification, plus **Cash on Delivery (COD)**
  - Order tracking (`/track-order`) and downloadable **PDF GST Tax Invoices** (`/api/orders/[orderNumber]/invoice`)
  - Transactional email notifications via SMTP (`nodemailer`)

### Admin Portal (`/admin`)
- Protected staff login (`/admin/login`) with **TOTP Two-Factor Authentication** (QR setup + hashed backup recovery codes) and **Role-Based Access Control** (`admin`, `manager`, `editor`)
- Real-time revenue, orders, customers, inventory, and low-stock alert metrics
- Product, variant, SKU, stock, discount, and publish state management
- Order status updates, courier/AWB tracking, customer notifications, and refund processing
- Coupon CRUD, Homepage CMS & SEO metadata editor, customer role management, and immutable security audit logs

### Security & SEO
- `bcryptjs` password hashing (cost 12), `HttpOnly` `SameSite=Lax` DB-backed sessions, AES-256-GCM encrypted 2FA secrets, same-origin CSRF checks, sliding-window rate limiting, and OTP brute-force lockout
- Strict security headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)
- Dynamic `generateMetadata`, canonical URLs, Open Graph, `Organization` & `Product` JSON-LD structured data, `/sitemap.xml`, and `/robots.txt`

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling & Motion**: Tailwind CSS v4, Framer Motion, Lucide React
- **Database & ORM**: PostgreSQL (`pg` for production, `@electric-sql/pglite` for zero-server local persistence) with Drizzle ORM
- **Validation & Security**: Zod, `bcryptjs`, `otpauth`, `qrcode`
- **Payments, Email & PDF**: `razorpay`, `nodemailer`, `pdfkit`
- **Testing**: Vitest

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
By default, `.env` uses `pglite://./data/crafyor-pg` so you can run PostgreSQL locally without an external database server. For external PostgreSQL (or `docker-compose.yml`), set `DATABASE_URL` to a `postgresql://...` connection string.

### 3. Run Migrations & Seed Data
```bash
npm run db:migrate
npm run db:seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) for the storefront or [http://localhost:3000/admin/login](http://localhost:3000/admin/login) for the admin portal.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Start Next.js production server |
| `npm run lint` | Run ESLint across project source |
| `npm test` | Run automated Vitest suite |
| `npm run db:migrate` | Apply PostgreSQL SQL migrations |
| `npm run db:seed` | Seed launch categories, products, coupons, CMS & initial admin |
| `npm run db:backup` | Export database snapshot JSON to `backups/` |

---

## Project Structure

```text
├── drizzle/               # SQL schema migrations
├── public/images/         # Brand logos & studio/product photography
├── src/
│   ├── app/               # App Router pages, SEO routes & API handlers
│   ├── components/        # Reusable UI, AuthModal, BlueprintShowcase, CartDrawer
│   ├── context/           # StoreContext (cart, wishlist, auth & modal state)
│   ├── data/              # Shared catalog types & setup presets
│   ├── db/                # Drizzle schema, connection, migrate, seed & backup
│   └── lib/               # Auth, 2FA TOTP, pricing, Razorpay, PDF invoice & security
├── tests/                 # Vitest automated integration tests
├── .env.example           # Environment variable template
├── docker-compose.yml     # Optional local PostgreSQL 16 container
└── DEPLOYMENT.md          # Production deployment, Razorpay & Admin 2FA guide
```

For production database setup, Razorpay webhooks, SMTP configuration, and Admin 2FA instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

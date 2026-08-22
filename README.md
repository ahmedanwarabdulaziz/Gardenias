# Gardenias Healthcare Clinic — Website & Booking System

A public website and online booking system for Gardenias Healthcare Clinic (Milton, ON), built with Next.js, Supabase, and Square.

## 🏥 Features

### Admin Dashboard
- **Real authentication** — Supabase Auth (email/password), admin accounts seeded manually
- **Staff, categories & services management** — with drag-to-reorder
- **Social media & SEO settings**
- **Square catalog mapping** — link services/staff to Square items and team members
- **Reports** — live revenue/booking data pulled directly from Square

### Public Website
- **Online booking** at `/book` — service → practitioner → time → details → card-on-file → confirmation, backed by the Square Bookings/Cards APIs
- **Optional customer accounts** at `/account` — guest checkout always stays available; logged-in customers get their details pre-filled and their Square customer ID reused automatically
- **SEO-optimized** — per-service and per-staff structured data, dynamic sitemap
- **Responsive, Material-UI based UI**

## 🚀 Tech Stack

- **Frontend**: Next.js 16 (App Router) with TypeScript
- **Styling**: Material-UI (MUI) v7
- **Backend**: Supabase (Postgres, Auth, Row Level Security)
- **Images**: Cloudflare R2, uploaded through an admin-gated API route
- **Booking & Payments**: Square (Bookings, Cards, Customers, Catalog APIs)
- **Deployment**: Vercel

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd healthcare-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   Copy `.env.example` to `.env.local` and fill in real values:
   ```bash
   cp .env.example .env.local
   ```
   You'll need credentials for Supabase, Square, and Cloudflare R2 — see `.env.example` for the exact variable names.

4. **Apply the database schema**
   Run every file in `supabase/migrations/`, in order, in your Supabase project's SQL Editor.

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🔐 Access

### Admin Dashboard
- **URL**: `/admin`
- **Auth**: Supabase Auth (email/password). There's no public sign-up for admin access — accounts are seeded directly (see `scripts/seed-admin.mjs`).
- **Sections**: Staff, Categories, Services, Social Media, SEO, Square mapping, Reports

### Customer Accounts
- **URL**: `/account/login` / `/account/register`
- Optional — booking works fully as a guest without one.

### Public Website
- **URL**: `/`
- Booking flow at `/book`.

## 🏗️ Project Structure

```
healthcare-system/
├── app/
│   ├── admin/              # Admin dashboard (categories, staff, services, reports, ...)
│   ├── account/            # Customer login/register/account pages
│   ├── auth/callback/      # Supabase auth confirmation callback
│   ├── book/                # Public booking flow
│   ├── services/, staff/, about/, contact/   # Public content pages
│   └── api/
│       ├── square/          # Booking, availability, save-card, catalog routes
│       ├── booking/         # Public read-only booking data
│       └── admin/           # Admin-only routes (reports, image upload)
├── components/
│   ├── admin/, booking/, services/, staff/, website/, account/
├── lib/
│   ├── supabase/            # Browser / server / admin / public Supabase clients
│   ├── square.ts            # Square client
│   ├── r2.ts                 # Cloudflare R2 client
│   ├── categoryService.ts, staffService.ts, serviceService.ts, ...
│   └── seo/                  # Metadata & structured-data helpers
├── supabase/migrations/     # SQL schema + RLS policies, applied in order
└── scripts/                  # One-off/maintenance scripts (migration, admin seeding)
```

## 🎨 Design System

### Colors
- **Primary**: `#008d80` (teal) — headers, navigation, primary actions
- **Secondary**: `#f27921` (orange) — accents
- **Background**: `#f8f9fa` (light gray)

### Typography
- **Headers**: Playfair Display (serif)
- **Body**: Source Sans Pro (sans-serif)

## 🔧 Configuration

### Supabase
- Postgres database with Row Level Security on every table — public reads are scoped to active rows, all writes require an authenticated admin.
- Schema and policies live in `supabase/migrations/`; apply them in order in the SQL Editor.

### Square
- Booking, availability, card-on-file, and catalog data all come live from Square — there is no local mirror of booking data.
- Map services/staff to Square catalog items/team members under **Admin → Square**.

### Cloudflare R2
- Object storage for staff/service/category images.
- Uploads go through `/api/admin/upload` (admin-gated) — the browser never talks to R2 directly.

## 📱 Responsive Design

- Mobile-first, Material-UI responsive breakpoints throughout.

## 🚀 Deployment

### Vercel (recommended)
1. Connect the repository to Vercel.
2. Add every variable from `.env.example` in Project Settings → Environment Variables.
3. Deploy.

### Manual
```bash
npm run build
npm start
```

## 🔒 Security

- Real Supabase Auth for both admin and customer accounts — no client-side or hardcoded credentials.
- Row Level Security enforced at the database level on every table.
- Admin-only API routes gated by `middleware.ts`, verified server-side.
- Images upload through a server-side, admin-gated route — no direct browser-to-storage writes.

## 🛠️ Development

### Available Scripts
- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run start` — start the production server
- `npm run lint` — run ESLint
- `node scripts/clear-cache.js` — clear the local Next.js build cache

## 📞 Support

- Email: Info@gardenias-healthcare.net
- Phone: +1 (647) 328-6563

## 📄 License

© 2026 Gardenias Healthcare Clinic Inc. All rights reserved.

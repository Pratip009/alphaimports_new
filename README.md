# LucentStone — Diamond & Gemstone eCommerce Platform

Production-ready eCommerce platform for diamonds and gemstones built with Next.js 14 App Router, PostgreSQL (Prisma), Elasticsearch, Cloudinary, and Redis.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Next.js App                          │
│                                                             │
│   Store (SSR/SSG)          Admin (SSR, auth-gated)         │
│   /store/**                /admin/**                        │
│                                                             │
│   Server Components        Server Actions (mutations)       │
│   ─────────────────        ──────────────────────────────  │
│   Read from ES (fast)      Write to PostgreSQL              │
│   Cache via Redis          Sync to Elasticsearch            │
└─────────────────────────────────────────────────────────────┘
         │ Read                        │ Write
         ▼                             ▼
┌─────────────────┐          ┌──────────────────────┐
│  Elasticsearch  │◄─ Sync ──│     PostgreSQL        │
│  (search/read)  │          │  (write/source of     │
│                 │          │      truth)           │
└─────────────────┘          └──────────────────────┘
         │
         ▼
┌─────────────────┐
│     Redis       │
│  (cache layer)  │
└─────────────────┘
```

**Key design decisions:**
- **PostgreSQL = write DB** (source of truth for all mutations)
- **Elasticsearch = read DB** (all product listing, search, filtering)
- **Sync strategy**: Immediate sync after every write via `syncProductToES()`. For high-volume, swap with a message queue (BullMQ/SQS).
- **Server Components by default** — only use `"use client"` for interactive UI
- **Server Actions** for all mutations — no separate API routes needed
- **Pagination**: Uses ES `search_after` for deep pagination beyond 10K docs

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Search | Elasticsearch 8 |
| Images | Cloudinary (signed uploads) |
| Cache | Redis (Upstash) |
| Auth | JWT (jose) + HTTP-only cookies |
| Validation | Zod |
| Styling | Tailwind CSS |
| State | Zustand (cart only) |

---

## Project Structure

```
src/
├── app/
│   ├── admin/                    # Admin panel (role-gated)
│   │   ├── layout.tsx            # Auth check for ADMIN/MANAGER
│   │   ├── page.tsx              # Dashboard with stats
│   │   ├── products/             # Product CRUD
│   │   ├── orders/               # Order management
│   │   ├── inventory/            # Stock management
│   │   └── users/                # User management
│   ├── store/                    # Public store
│   │   ├── layout.tsx            # Header + Footer
│   │   ├── page.tsx              # Homepage (ISR 60s)
│   │   ├── products/             # Product listing (SSR)
│   │   │   └── [slug]/           # Product detail (SSR + Redis cache)
│   │   ├── cart/                 # Cart (client-side Zustand)
│   │   └── checkout/             # Checkout (requires auth)
│   ├── auth/                     # Login + Register
│   └── api/
│       ├── search/               # REST endpoint for client-side search
│       └── upload/sign/          # Cloudinary signed upload params
├── actions/                      # Server Actions (mutations)
│   ├── product.actions.ts
│   ├── auth.actions.ts
│   └── order.actions.ts
├── components/
│   ├── store/                    # Store-facing components
│   └── admin/                    # Admin components
├── lib/
│   ├── prisma/client.ts          # Singleton Prisma client
│   ├── elasticsearch/
│   │   ├── client.ts             # ES client singleton
│   │   ├── mappings.ts           # Index mappings & settings
│   │   └── search.ts             # Search logic, aggregations
│   ├── auth/index.ts             # JWT, cookies, role guards
│   ├── cloudinary/index.ts       # Signed upload, transforms
│   ├── redis/index.ts            # Graceful caching layer
│   ├── services/
│   │   ├── product.service.ts    # Product business logic + ES sync
│   │   └── order.service.ts      # Order + inventory logic
│   └── validations/index.ts      # Zod schemas
├── hooks/
│   └── useCart.ts                # Zustand cart store
├── middleware.ts                 # Auth guards + security headers
└── types/                        # Shared TypeScript types
```

---

## Quick Start

### 1. Prerequisites

- Node.js 18+
- Docker (for local services)

### 2. Start infrastructure

```bash
docker-compose -f docker/docker-compose.yml up -d
```

This starts:
- PostgreSQL on `localhost:5432`
- Elasticsearch on `localhost:9200`
- Kibana on `localhost:5601` (ES GUI)
- Redis on `localhost:6379`

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment

```bash
cp .env.example .env
```

Edit `.env` — for local Docker, these defaults work:
```env
DATABASE_URL="postgresql://gemstone:gemstone_dev@localhost:5432/gemstone_store"
ELASTICSEARCH_URL="http://localhost:9200"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-32-char-secret-here-change-this"
```

Add your Cloudinary credentials from [cloudinary.com](https://cloudinary.com).

### 5. Set up database

```bash
npm run db:push        # Push schema to PostgreSQL
npm run db:seed        # Seed with sample products
```

### 6. Set up Elasticsearch

```bash
npm run es:setup       # Create index with mappings
npm run es:index       # Bulk-index all products from DB
```

### 7. Start dev server

```bash
npm run dev
```

Open:
- **Store**: [http://localhost:3000/store](http://localhost:3000/store)
- **Admin**: [http://localhost:3000/admin](http://localhost:3000/admin)

**Seed credentials:**
- Admin: `admin@lucentstone.com` / `admin123456`
- Customer: `customer@example.com` / `customer123`

---

## Key Features

### Search & Filtering (Elasticsearch)
- Full-text search across name, description, attributes
- Multi-value AND filters (shape, cut, color, clarity, etc.)
- Price, carat, mm range filters
- Faceted aggregations for sidebar counts
- `search_after` pagination for 100K+ products

### Admin Panel
- Product CRUD with dynamic attribute forms (Diamond vs Gemstone)
- Cloudinary signed direct uploads (API secret never exposed to browser)
- Real-time inventory management
- Order status workflow (Pending → Confirmed → Shipped → Delivered)
- Role-based access (Admin sees Users tab, Manager does not)

### Security
- JWT in HTTP-only cookies (not accessible to JS)
- Middleware-level auth checks before page render
- CSRF protection on mutating API routes
- Security headers on all responses (X-Frame-Options, CSP, etc.)
- Zod validation on all inputs (client + server)
- Rate limiting on search API

### Performance
- Server Components for zero client-side JS on product pages
- Redis caching for product pages (5 min TTL)
- ISR on homepage (60s revalidation)
- Cloudinary automatic format (WebP) + quality optimization
- Parallel data fetching with `Promise.all`

---

## Deployment

### Environment Variables (Production)

```env
DATABASE_URL="postgresql://..."              # Neon / Supabase / RDS
ELASTICSEARCH_URL="https://..."              # Elastic Cloud
UPSTASH_REDIS_REST_URL="https://..."         # Upstash Redis
UPSTASH_REDIS_REST_TOKEN="..."
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."
JWT_SECRET="..."                             # 32+ random chars
NEXT_PUBLIC_APP_URL="https://yourdomain.com"
```

### Recommended Stack (Production)
- **App**: Vercel (Edge Network + ISR out of the box)
- **DB**: Neon (serverless PostgreSQL) or Supabase
- **Search**: Elastic Cloud (managed Elasticsearch)
- **Cache**: Upstash Redis (serverless Redis)
- **Images**: Cloudinary (already integrated)

---

## Extending the Platform

### Adding a new attribute type
1. Add fields to `DIAMOND_FIELDS` or `GEMSTONE_FIELDS` in `ProductForm.tsx`
2. Update `DiamondAttributesSchema` or `GemstoneAttributesSchema` in `validations/index.ts`
3. Add the field to `PRODUCTS_MAPPING` in `mappings.ts`
4. Run `npm run es:setup` to update mappings
5. Add the field to `FilterSidebar.tsx` if it needs a filter

### Scaling to 1M+ products
1. Switch from immediate ES sync to a message queue (BullMQ with Redis)
2. Use `search_after` pagination (already implemented in `search.ts`)
3. Add more ES shards (`number_of_shards: 5` in mappings)
4. Add read replicas to PostgreSQL
5. Use Next.js Edge Runtime for search API route

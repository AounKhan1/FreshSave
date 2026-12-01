# FreshSave

A multi-vendor marketplace where Pakistani bakeries list products close to expiry at a discount, and customers reserve them for pickup before they go to waste.

Built with Next.js 15 (App Router, server actions), PostgreSQL with Drizzle ORM, and Tailwind CSS 4. All expiry logic runs in Asia/Karachi time.

> Demo project. Bakery names are used as sample vendors with invented listings and prices. Online payment is simulated.

## Roles

| Role | Can do |
|---|---|
| Customer | Search and filter deals, bakery storefronts, cart, checkout (cash on pickup or simulated card), order history, cancel while pending, favourites |
| Bakery owner | Register (needs admin approval), add/edit/hide/delete products with photo upload and exact expiry, adjust stock, confirm, ready and collected order flow, cancel with restock, sales analytics, customer list, storefront profile |
| Admin | Approve, reject, suspend or feature bakeries; suspend customers; take down listings; manage categories; cancel orders; platform-wide offer and listing rules; reports with CSV export |

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | ayesha@freshsave.pk, bilal@freshsave.pk, sana@freshsave.pk | customer123 |
| Bakery | gourmet@, tehzeeb@, layers@, breadbeyond@, delizia@ (all @freshsave.pk) | bakery123 |
| Bakery awaiting approval | crustcrumb@freshsave.pk | bakery123 |
| Admin (sign in at `/admin/login`) | admin@freshsave.pk | admin123 |

Seeded demo listings renew automatically after they expire, so the marketplace always has stock. Products that bakeries create themselves are never renewed.

## How the important rules are enforced

- **Expired or sold-out items can't be bought.** Listings are filtered by `expires_at > now()` and `quantity > 0` everywhere. Checkout locks the product rows (`SELECT … FOR UPDATE`), re-checks expiry and stock, then decrements quantity in one transaction, so two customers can't buy the last item.
- **Cancellations restock.** Cancelling (by the customer, bakery or admin) returns quantities to the shelf and marks card payments refunded (simulated).
- **Roles.** Passwords are hashed with bcrypt. Sessions are random tokens stored hashed in the database and sent as httpOnly cookies. Every page and server action checks the role on the server; middleware only does a first-pass redirect.
- **Listing rules.** Admin sets the minimum discount and the latest allowed expiry; the product form enforces both.

## Run locally

```bash
npm install
cp .env.example .env.local        # set DATABASE_URL to a Postgres 14+ database
npm run db:setup                  # creates tables and loads demo data if the database is empty
npm run dev
```

`npm run db:seed` wipes the database and reloads the demo data.

## Deploy on Vercel

1. Import the repository in Vercel.
2. Add a Postgres database (Storage → Neon) and connect it to the project. This sets `DATABASE_URL`.
3. Deploy. The build runs `scripts/setup-db.ts`, which applies migrations and loads the demo data into an empty database.

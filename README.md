# Modern Animated .NET E-Commerce Store

Premium menswear ecommerce platform built with React, Vite, Tailwind CSS, Framer Motion, Axios, and a .NET 8 minimal API backend.

## Features

- Animated professional storefront with sale banners
- Product catalog with categories, search, filters, sorting, wishlist, cart, checkout, reviews, related products, and recently viewed products
- User dashboard with profile, orders, invoices, and return requests
- Admin dashboard for sales, profit/loss, banners, coupons, categories, product management, payments, orders, returns, settings, notifications, activity, and history
- Seeded .NET API data for products, orders, coupons, banners, shipping, returns, and demo accounts
- Demo payment intent flow with the same frontend checkout behavior
- CSV product/order exports and JSON invoice export

## Tech Stack

- React.js + Vite
- Tailwind CSS
- Framer Motion
- .NET 8 minimal API
- Context API
- React Router DOM
- Axios

## Project Structure

```text
client/   React storefront, user dashboard, admin dashboard
server/   .NET 8 API with seeded in-memory ecommerce data
docs/     Deployment, QA, and presentation notes
```

## Quick Start

1. Install frontend dependencies:

```bash
npm install
```

2. Run both apps:

```bash
npm run dev
```

Frontend: `http://localhost:5173`  
Backend API: `http://localhost:5001/api`

## Demo Accounts

- Admin: `admin@modernstore.dev` / `Admin1234!`
- Customer: `user@modernstore.dev` / `User1234!`

## Useful Scripts

```bash
npm run dev
npm run dev:client
npm run dev:server
npm run build
npm run build:server
npm run lint
npm run check:env
```

## API Data

The .NET backend loads its demo catalog from:

```text
server/Data/seed-data.json
```

It keeps data in memory while the API is running, which is ideal for local preview and portfolio demos. Restarting the API resets the demo data to the seed file.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

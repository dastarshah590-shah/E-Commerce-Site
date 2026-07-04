# QA Checklist

## Storefront

- Home page loads with active sale banner.
- Shop filters by category, search, sort, and price.
- Product details show variants, reviews, related products, and recently viewed items.
- Wishlist requires sign-in and saves products.
- Cart quantity updates, coupons, shipping, tax, and totals stay consistent.

## Checkout

- COD order can be placed.
- Bank transfer order can be placed.
- Card checkout renders Stripe Payment Element when Stripe keys are configured.
- Order totals match cart totals.
- User dashboard shows placed orders.
- Invoice download works.
- Return request creates an admin-visible return.

## Admin

- Admin route blocks non-admin users.
- Product create/edit/delete works.
- Category create works.
- Sale/event banner create/activate/delete works.
- Coupons create/apply/pause/delete work.
- Orders can change status.
- Payments can be marked paid.
- Returns can move through requested, approved, received, refunded, rejected.
- Profit page shows cost, selling value, sold profit, and margin.
- CSV exports download products and orders.

## Production

- Render API has `NODE_ENV=production`.
- Vercel has `VITE_API_URL` pointed at Render.
- .NET API health endpoint responds at `/api/health`.
- Cloudinary upload works.
- Stripe webhook receives events.
- SMTP sends order/payment/return notifications.

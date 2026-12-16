# EVOLVO — e-commerce + verified resale marketplace (MERN)

React (Vite) frontend · Node/Express 5 API · MongoDB Atlas · JWT auth.

## Run it

```bash
# 1. Backend
cd backend
cp .env.example .env        # fill MONGO_URI (Atlas) and JWT_SECRET (16+ chars)
npm install
npm run seed                # creates the admin (ADMIN_EMAIL/ADMIN_PASSWORD from .env), 12 products, coupon WELCOME10
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal, project root)
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

Atlas is a replica set, which orders need (they use MongoDB transactions). A local `mongod` must be started as a replica set.

## Tests

```bash
cd backend && npm test      # 31 integration tests against a real MongoDB replica set
```
Set `TEST_MONGO_URI` to point at a local replica set (default `mongodb://127.0.0.1:27017/?directConnection=true`, database `evolvo_test`, dropped after each run — never point it at production).

## What is complete and tested

| Area | Status |
|---|---|
| Auth: register, login, `/me`, edit profile, change password, rate limiting | Complete |
| Catalogue: search, category/price/stock filters, sort, pagination, ratings | Complete |
| Cart + wishlist (server-side, per user) | Complete |
| Orders: transactional stock, server-side pricing, coupons, cancel (restores stock/coupon), status state machine | Complete (COD only) |
| Reviews: only after delivery, one per product, admin moderation, rating aggregation | Complete |
| Resale: ownership checked against delivered orders, admin approval, buyer purchase (atomic), ownership transfer | Complete (COD only) |
| Notifications: created by orders, resale, status changes | Complete |
| Admin panel: dashboard, orders, products, resale approval, reviews, coupons, customers | Complete |
| Shipping: manual tracking number + status timeline | Complete (manual) |
| UI: React Router, design system, responsive, skeleton/empty/error states, accessible | Complete |

## Not implemented yet (needs your accounts/keys — deliberately not faked)

- **Online payment** (Razorpay/Cashfree etc.) — the API returns `501` for `paymentMethod: "online"` and the UI shows "Coming soon".
- **Refunds** — impossible until a gateway exists. Cancelling a *paid* order tells the user a manual refund is required.
- **Live courier tracking** — tracking numbers/status are entered by an admin.
- **Generative AI assistant** — the assistant searches the live catalogue by budget/category/keywords (rule-based). Plugging in an LLM needs a provider key.
- **Email/OTP, forgot-password** — needs an email provider.
- **Cloud image storage** — resale photos are compressed in the browser and stored in MongoDB (max 4, ~150 KB each).
- Ownership & care reminders from the blueprint (maintenance schedule, warranty tracking) — not built.

## Design decisions you should know about

- Resale asking price may not exceed the price the seller paid.
- The cart/wishlist/checkout require login (no guest cart).
- Delivery fee is ₹0; change `shippingFee` in `orderController.js` to charge one.
- JWT is kept in `localStorage` (simple; vulnerable to XSS). Moving to httpOnly cookies is the next hardening step.

## Layout

```
backend/  app.js  server.js  config/  models/  controllers/  routes/  middleware/  Services/  scripts/seed.js  tests/
src/      App.jsx  main.jsx  services/api.js  context/  hooks/  components/  components/ui/  components/admin/
```

## Viva demo script (5 minutes)

1. Home → search "headphones" → product page.
2. Sign up → add to cart (drawer) → checkout → apply `WELCOME10` → place COD order.
3. Log in as admin → Orders → move it confirmed → processing → shipped (tracking no.) → delivered.
4. As the customer: Orders → Track timeline → notifications → write a review.
5. My Resale → sell the delivered item → admin approves it → marketplace.
6. Second account buys it → the item leaves the marketplace and becomes that buyer's to resell.

# RuralRoots

RuralRoots is a full-stack agri-tourism and rural commerce platform built with Next.js, Express, and MongoDB. It connects tourists and buyers with verified farms, rural stays, and local artisans across India.

## What's included

- **Accounts & Role Access**: Separate portals for Tourists, Farmers/Artisans, Service Providers, and Admins using JWT HTTP-only cookies (`ruralroots_token`), `bcryptjs` password hashing, and email OTP verification before dashboard access.
- **Unified Business Registration**: Category-specific onboarding for Agricultural, Dairy, Poultry, Fishery, Sericulture, and Artisan & Handicraft businesses, routed through a common admin approval flow before appearing in the public marketplace.
- **Farm Stays & Availability**: Farmers can list stays, manage rooms/pricing, and set date and time-slot capacity.
- **Bookings, Cancellations & Demo Payments**: Full booking lifecycle (`PENDING_PAYMENT` → `CONFIRMED` → `COMPLETED` / `CANCELLED`) with configurable refund rules and an internal Demo Mode payment simulator (UPI, Card, Net Banking) with downloadable receipts.
- **Marketplace & Orders**: Product listings, shopping cart, checkout, and order tracking for both buyers and farmers.
- **AI Travel Assistant**: Powered by Google Gemini (`@google/genai`) on the backend using real MongoDB farm data and availability. Supports conversation history, location/radius search, budget estimation, conversational booking, and English / हिंदी / Hinglish responses.
- **Notifications & Reviews**: Real-time updates via Socket.IO and verified-booking reviews.

## Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Recharts, Zustand, Socket.IO Client
- **Backend**: Node.js, Express, MongoDB + Mongoose, Zod, Multer, Helmet, Socket.IO, `@google/genai`
- **Testing**: `node --test`, `supertest`, `mongodb-memory-server`

## Folder layout

```text
├── src/                  # Next.js pages, components, context, and API helpers
├── public/               # Static images, logos, and media
├── next.config.ts        # Proxies /api/* and /uploads/* to BACKEND_URL
├── package.json
└── backend/
    ├── src/
    │   ├── config/       # DB connection and env.js
    │   ├── controllers/
    │   ├── middleware/
    │   ├── models/
    │   ├── routes/
    │   ├── seed/         # seedAdmin.js and seedSampleFarms.js
    │   ├── services/
    │   ├── tests/
    │   └── server.js
    ├── uploads/          # Uploaded farm, stay, and artisan images
    └── package.json
```

## Running locally

You'll need Node.js (18+) and a running MongoDB instance (local or Atlas).

1. **Install dependencies**

```bash
npm install
cd backend && npm install && cd ..
```

2. **Configure environment variables**

Create `backend/.env` (you can copy `backend/.env.example`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/ruralroots
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
COOKIE_NAME=ruralroots_token
CLIENT_URL=http://localhost:3000

ADMIN_EMAIL=admin@ruralroots.in
ADMIN_PASSWORD=ChangeMe@2026
ADMIN_NAME=Shajju
ADMIN_PHONE=+91 6386554887

# SMTP Email (OTP Verification & Password Reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=your_email@gmail.com

GEMINI_API_KEY=your_gemini_api_key
```

Create `.env.local` in the project root:

```env
BACKEND_URL=http://127.0.0.1:5000
NEXT_PUBLIC_API_URL=http://localhost:5000
```

3. **Seed initial data (optional)**

```bash
cd backend
npm run seed:admin
npm run seed:farms
cd ..
```

4. **Start both servers**

Backend:
```bash
cd backend
npm run dev
```

Frontend (in a second terminal):
```bash
npm run dev
```

Visit `http://localhost:3000`.

## Running tests & checks

Backend test suite (uses an in-memory MongoDB server):
```bash
cd backend
npm test
```

Frontend typecheck and lint:
```bash
npx tsc --noEmit
npm run lint
```

## Deploying

The frontend and backend deploy as two separate services.

### 1. Database
Set up a cluster on MongoDB Atlas and grab the connection string for `MONGODB_URI`.

### 2. Backend (Render, Railway, or VPS)
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `SMTP_*`, `GEMINI_API_KEY`, and set `CLIENT_URL` to your deployed frontend URL (for CORS and email links).
- Run `npm run seed:admin` once if you need the default admin account in production.
- Note: User uploads are stored in `backend/uploads/`. If your host uses an ephemeral filesystem, attach a persistent disk or switch uploads to cloud storage.

### 3. Frontend (Vercel)
- Root directory: `.`
- Build command: `npm run build`
- Start command: `npm start`
- Add `BACKEND_URL` (used by `next.config.ts` to proxy `/api/*` and `/uploads/*`) and `NEXT_PUBLIC_API_URL` (used by the Socket.IO notification client), both pointing to your deployed backend URL.

# OrderHub — Workplace Pre-Order, Staging & Pickup System

A real-time customer pre-order, staging, and fulfillment Progressive Web App (PWA) designed for retail and service workplaces — including grocery stores, bakeries, coffee shops, dark stores, florists, and pickup hubs across multi-store locations.

---

## Key Capabilities

| Area | Details |
|---|---|
| **Multi-Store Organization** | Create, configure, and remove custom store locations, branches, or fulfillment zones with no hardcoded store presets. |
| **Role-Based Access Control** | Strict separation between **Manager** and **Staff** roles, including location locking for staff and manager-exclusive procurement and team controls. |
| **Real-Time Multi-Device Sync** | WebSocket (`ws`) synchronization backed by SQLite in WAL mode broadcasts order intake, edits, status changes, and handovers across connected devices in real time. |
| **Authentication & Security** | Built-in `scrypt` cryptographic password/passcode hashing, email verification (`nodemailer`), per-IP API rate limiting, security headers, and optional **Clerk** SSO integration. |
| **Order Lifecycle & Archiving** | Full workflow from intake to staging, customer handover, and archiving—with search, filter tabs, live metrics, order restoration, and manager-only purge controls. |
| **Supplier Procurement Queue** | Dedicated distributor and supplier checklist visible exclusively to managers for prioritizing restocks and vendor orders. |
| **Mobile-First PWA & Design System** | Built on `DESIGN.md` using **Tailwind CSS v4** (`#f5f6f4` daylight canvas, `#141a16` high-contrast primary actions, `#0070f3` focus rings), portaled bottom-sheet modals, `44×44px` touch targets, `16px+` inputs (preventing iOS Safari auto-zoom), safe-area insets, and a service worker (`sw.js`). |

---

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Lucide React, Clerk React (optional)
- **Backend:** Node.js, Express 5, WebSockets (`ws`), Nodemailer, Clerk Express (optional)
- **Database:** SQLite via `better-sqlite3` (WAL mode)

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run in Development

```bash
# Start both the Express backend (port 3000) and Vite frontend (port 5173)
npm run dev

# Or run each process individually
npm run dev:backend   # Backend with --watch
npm run dev:frontend  # Vite dev server
```

### 3. Build & Run for Production

```bash
npm run build
npm start
```

`npm start` launches `server.js`, which serves the compiled `dist/` bundle alongside the REST API and WebSocket server on `PORT` (default `3000`).

---

## Workplace Setup & Team Onboarding

### Initial Manager & Workplace Setup
1. Open the app (`http://localhost:5173` in dev, or `http://localhost:3000` in production).
2. Select **Create Workplace** on the sign-in screen.
3. Enter your **Manager Name**, **Work Email**, **Password**, and **Business / Workplace Name**.
4. Create your first store location (e.g., *Main Store*, *Downtown Branch*, *Warehouse Depot*).
5. Submit to launch the live operations dashboard.

### Managing Stores & Staff
1. Open **Stores & Staff** from the header (Manager-only).
2. **Store Locations:** Add new branches or remove retired locations.
3. **Team Members:** Add staff or additional managers with their email, role, assigned store, and access passcode.

---

## Role-Based Permissions

### Manager
- Switch between individual store locations or view cross-store operations.
- Access the **Supplier Procurement Queue** for distributor and vendor tracking.
- Create and delete store locations.
- Onboard, update, and remove team members and customize role/store assignments.
- Purge archived orders.

### Staff
- Locked to their assigned store location for focused, distraction-free fulfillment.
- Supplier procurement, store management, and purge controls are hidden.
- Full access to order intake, order editing, status/payment updates, customer handover, and archived order viewing/restoration.

---

## Environment Configuration (Optional)

OrderHub works out of the box with built-in SQLite authentication. Configure `.env` or `.env.local` if you want to enable optional services:

| Variable | Purpose |
|---|---|
| `PORT` | Backend HTTP/WebSocket port (defaults to `3000`) |
| `CORS_ORIGINS` | Comma-separated list of additional allowed origins |
| `TRUST_PROXY` | Set to `true` or `1` when running behind a reverse proxy |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk Publishable Key (`pk_test_...` / `pk_live_...`) for optional SSO & password reset |
| `CLERK_SECRET_KEY` | Clerk Secret Key for backend API token verification |

> You can also supply a Clerk Publishable Key directly from the login screen via the **Set Clerk Key** modal.

---

## Project Structure

```text
├── server.js                 # Express app, security headers, CORS, rate limiting & WebSocket setup
├── server/
│   ├── config/               # SQLite database initialization & schema
│   ├── controllers/          # Auth, orders, staff, stores, stats & system handlers
│   ├── middleware/           # Auth & manager role guards
│   ├── models/               # SQLite data access (orders, members, stores, workplaces, stats)
│   ├── routes/               # REST API route definitions (/api/*)
│   └── services/             # Auth (scrypt & rate limiting), email (Nodemailer) & WebSocket sync
├── src/
│   ├── App.jsx               # Main dashboard & view orchestration
│   ├── components/           # Order cards, modals, bottom dock, procurement, auth & management UI
│   ├── context/              # AuthContext
│   ├── hooks/                # useOrders (real-time state & WebSocket sync)
│   └── index.css             # Tailwind v4 & DESIGN.md tokens
├── public/                   # PWA manifest.json, sw.js & app icons
├── DESIGN.md                 # UI design system specification
└── AGENTS.md                 # Engineering & mobile UX guidelines
```

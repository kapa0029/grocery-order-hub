# OrderHub — Universal Workplace Pre-Order & Pickup System 📦

A real-time customer pre-order, staging, and fulfillment platform designed for **any retail or service workplace** — including grocery stores, bakeries, coffee shops, dark stores, florists, and pickup hubs across customizable multi-store locations.

---

## ⚡ Key Highlights & Architecture

| Feature | Description |
|---|---|
| **Dynamic Store Locations** | No hardcoded or pre-set stores. Managers have full freedom to create, configure, and delete custom store locations, branches, or fulfillment zones. |
| **Secure Authentication** | Cryptographic password hashing (`scrypt`) built into SQLite WAL engine. Support for manager account setup, employee passcodes, and optional Clerk SSO integration. |
| **Simple Team Onboarding** | Managers can onboard staff members, designate their role (Manager vs. Staff), assign them to specific store locations, and generate access passcodes. |
| **Strict Role-Based UI Isolation** | Staff members see an active, distraction-free order intake and pickup board locked to their location. The **Supplier Procurement Queue** is strictly reserved for managers. |
| **Customizable Workplace Name** | Set your business or organization name (e.g. *Metro Bakery*, *Green Valley Market*, *Central Roasters*) directly displayed in the app header and dashboard. |
| **Starbucks-Inspired Design** | Visual design matching `DESIGN.md`: Warm café neutral canvas (`#f2f0eb`), House Green header (`#1E3932`), Starbucks Green CTAs (`#00754A`), and 50px full-pill buttons. |
| **Mobile UX & iOS Standards** | 16px minimum input font to prevent iOS Safari auto-zoom, sticky modal headers for virtual keyboard handling, 44px minimum touch targets, and safe-area insets. |
| **Real-Time Multi-Phone Sync** | WebSocket synchronization over SQLite WAL engine broadcasts order updates across all staff devices in milliseconds. |

---

## 🚀 Getting Started

### 1. Launch the Application

```bash
# Start both backend server (port 3000) and Vite frontend (port 5173) together:
npm run dev

# Or run them individually:
npm run server      # Backend only
npm run dev:frontend # Frontend only

# Or build & run all-in-one production server:
npm run build
npm start
```

### 2. Initial Workplace & Manager Setup

1. Open the application in your browser (`http://localhost:5173`).
2. Switch to the **Create Workplace** tab on the sign-in screen.
3. Enter your **Manager Name**, **Work Email**, a **Secure Password**, and your **Business Name**.
4. Define your first store location (e.g. *Main Store*, *Downtown Branch*, *Warehouse Depot*).
5. Click **Create Workplace & Launch** to open your dashboard.

### 3. Adding Team Members & Managing Locations

- Open **"Stores & Staff"** in the top navigation bar (Manager exclusive).
- **Store Locations Tab**: Create additional branches or delete old ones.
- **Team Members Tab**: Add employees with their email, role, assigned store, and initial passcode. Share the generated passcode with your staff for instant sign-in.

---

## 🏢 Role-Based Permissions

- **Manager Role**:
  - Switch between any store location or view global operations.
  - Access the **Supplier Queue & Distributor Orders** checklist.
  - Add, edit, or delete store locations.
  - Onboard and manage staff permissions across all branches.
- **Staff Role**:
  - Automatically locked to their assigned store location.
  - Supplier procurement and management controls are completely hidden.
  - Fast, focused order intake, live tracking, and customer pickup handovers.

---

## 🔑 Clerk Free Authentication Setup (Optional)

OrderHub functions with built-in secure password authentication out of the box. If you wish to use **Clerk** for social login or enterprise SSO:

1. Sign up for a free Clerk account at [clerk.com](https://clerk.com).
2. Copy your **Publishable Key** (`pk_test_...`).
3. Add it to a `.env` file (`VITE_CLERK_PUBLISHABLE_KEY=pk_test_...`) or enter it directly via the **"Set Clerk Key"** modal on the login screen.

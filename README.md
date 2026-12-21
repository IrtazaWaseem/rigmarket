# RigMarket

**Peer-to-Peer Used PC Hardware Marketplace with an Automated Compatibility & Bottleneck Engine**

RigMarket is a full-stack MERN web application designed for buying and selling second-hand PC hardware components while validating hardware compatibility, estimating power supply requirements, and detecting CPU–GPU bottlenecks before purchase.

---

## 1. Project Overview

RigMarket brings together a structured used-hardware marketplace, a deterministic PC Build Assembler, a direct buyer–seller price negotiation workflow, and an admin moderation console within a single cohesive platform. Every listing stores structured technical specifications (socket, memory generation, TDP, wattage, capacity, and performance score) so buyers can filter parts accurately and validate multi-component builds directly against live inventory.

---

## 2. University Project Context

- **Course:** CSC336 — Web Technologies
- **Institution:** COMSATS University Islamabad
- **Program / Section:** BS Artificial Intelligence (BAI-5A)
- **Architecture:** MERN Stack (MongoDB, Express.js, React.js, Node.js) with layered REST API design and role-based access control

---

## 3. Problem Statement

General-purpose classifieds platforms (such as OLX or Facebook Marketplace) treat used PC parts as unstructured text listings. Buyers frequently face four recurring problems:

1. **Hardware Incompatibility:** Accidentally pairing mismatched CPU/motherboard sockets (e.g., AM4 CPU with an AM5 board) or incompatible memory generations (DDR4 RAM with a DDR5 motherboard).
2. **Power Supply Miscalculation:** Selecting underpowered PSUs that fail under real CPU + GPU load or lack safe operating headroom.
3. **Performance Imbalance:** Pairing an entry-level CPU with a flagship GPU (or vice versa), resulting in severe bottlenecks.
4. **Unstructured Negotiation & Privacy Risks:** Exposing personal phone numbers publicly before a seller agrees to a deal, and lacking moderation controls for fraudulent listings or abusive accounts.

RigMarket solves these issues by enforcing structured category-aware hardware specifications, running a deterministic backend compatibility engine, revealing counterparty phone numbers strictly after offer acceptance, and providing administrative moderation tools.

---

## 4. Main Features

### Implemented Features
- **User Authentication & Session Persistence:** Registration (`buyer` or `seller`), login, bcrypt password hashing, JWT verification against live database account status, and automatic session restoration via `GET /api/auth/me`.
- **Hardware Marketplace & Multi-Parameter Search:** Browse, search, and paginate available listings across 6 categories (`CPU`, `GPU`, `Motherboard`, `RAM`, `PSU`, `Storage`) with keyword, category, condition, price range, socket, memory type, and seller-city filtering.
- **Seller Listing Management:** Category-aware specification forms, full CRUD, ownership enforcement (with admin override), status transition guards, and soft deletion (`status: 'removed'`).
- **PC Build Assembler & Compatibility Engine:** 6-slot interactive builder allowing both compatible and intentionally incompatible selections (to demonstrate conflict detection), real-time backend validation (`POST /api/builds/validate`), wattage and PSU headroom analysis, bottleneck classification, `sessionStorage` draft persistence, and authenticated build snapshots (`POST /api/builds`, `GET /api/builds/my`, `GET /api/builds/:id`, `DELETE /api/builds/:id`).
- **Offer & Negotiation Workflow:** Buyers submit PKR offers on available listings, withdraw pending offers, and view unlocked seller contact details upon acceptance. Sellers review received offers, reject bids, or accept an offer—atomically reserving the listing (`status: 'reserved'`) and automatically rejecting all competing pending offers on that listing.
- **Admin Moderation Console:** Paginated user discovery (`GET /api/auth/users`), account activation/deactivation with self-lockout protection (`PATCH /api/auth/users/:id/status`), and fraudulent listing removal (`PUT /api/listings/:id`).
- **Security & Operational Hardening:** Helmet security headers, strict `CLIENT_URL` CORS allowlist, `100kb` JSON body cap, per-route authentication rate limiting (`20` failed attempts / `15` min), fail-fast `JWT_SECRET` startup check, centralized error normalization, atomic partial unique index for duplicate pending offers, and isolated test database safety guards.

### Future Possibilities (Not Currently Implemented)
- Online escrow / payment gateway integration (e.g., JazzCash, EasyPaisa, Stripe).
- Real-time WebSocket chat or push notifications.
- Cloud image upload / gallery storage (e.g., Cloudinary or S3).
- Seller rating, review, and verified-delivery reputation system.
- Multi-region Redis-backed rate limiting and MongoDB replica-set multi-document transactions.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router v6, Axios, Bootstrap 5, Custom CSS |
| **Backend** | Node.js (ES Modules), Express.js 4, Mongoose 8 |
| **Database** | MongoDB (dedicated `rigmarket` dev DB & `rigmarket_test` test DB) |
| **Auth & Security** | `jsonwebtoken` (JWT), `bcrypt`, `helmet`, `cors`, `express-rate-limit` |
| **Testing** | Node.js built-in test runner (`node --test`) + `node:assert/strict` + Postman Collection |

---

## 6. System Architecture

RigMarket uses a decoupled Client–Server REST architecture with a strict layered backend pattern:

```text
React + Vite SPA (localhost:5173)
  │  Axios (Bearer JWT + /api proxy)
  ▼
Express.js REST API (localhost:5000)
  ├── Global Middleware: Helmet -> CORS -> JSON (100kb) -> Request Logger
  ├── Route Layer:       authRoutes | listingRoutes | buildRoutes | offerRoutes
  ├── Route Middleware:  rateLimiter -> verifyJWT -> authorizeRoles -> ownership -> validateSpecs
  ├── Controller Layer:  Thin HTTP request/response adapters wrapped in asyncHandler
  ├── Service Layer:     Business logic (auth, listings, builds, compatibilityEngine, offers)
  ├── Model Layer:       Mongoose schemas & indexes (User, Listing, SavedBuild, Offer)
  └── Error Layer:       notFoundHandler -> centralErrorHandler (standard JSON error contract)
  ▼
MongoDB (rigmarket / rigmarket_test)
```

- **Backend as Single Source of Truth:** All compatibility math, wattage calculations, bottleneck rules, role checks, ownership checks, and offer state transitions execute exclusively on the backend. Frontend guards only shape navigation and UX.
- **Standard Error Contract:** Every error response conforms to `{ "success": false, "message": "...", "errors": [...] }`.

---

## 7. Folder Structure

```text
rigmarket/
├── .gitignore
├── LICENSE
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       │   ├── common/          # ErrorAlert, LoadingSpinner, PageContainer, StatusBadge
│       │   └── layout/          # Footer, MainLayout, Navbar
│       ├── context/             # AuthContext (JWT state, /me restore, global 401 handler)
│       ├── hooks/               # useAuth
│       ├── lib/                 # apiClient (Axios interceptors), tokenStorage
│       ├── routes/              # AppRouter, ProtectedRoute, RoleRoute, GuestOnlyRoute
│       ├── styles/              # main.css
│       └── features/
│           ├── auth/            # LoginPage, RegisterPage, authApi
│           ├── marketplace/     # MarketplacePage, ListingDetailPage, Create/Edit, filters, Pagination
│           ├── builds/          # BuildAssemblerPage, SavedBuildsPage, SavedBuildDetailPage, PartPickerModal
│           ├── offers/          # OffersDashboardPage, Sent/Received pages, OfferForm, OfferCard
│           └── admin/           # AdminDashboardPage, UserManagementPage, ListingModerationPage
└── server/
    ├── .env.example
    ├── .env.test.example
    ├── package.json
    ├── postman/
    │   └── RigMarket.postman_collection.json
    ├── src/
    │   ├── app.js               # Express app factory & middleware pipeline
    │   ├── server.js            # DB bootstrap & graceful shutdown
    │   ├── config/
    │   │   ├── db.js            # Production/dev MongoDB connection
    │   │   └── testDb.js        # Safety-guarded test DB lifecycle helpers
    │   ├── controllers/         # auth, listing, build, offer controllers
    │   ├── middleware/          # auth, role, ownership, validate, rateLimit, error, notFound, logger
    │   ├── models/              # User, Listing, SavedBuild, Offer
    │   ├── routes/              # auth, listing, build, offer routers
    │   ├── scripts/
    │   │   └── seed.js          # Idempotent development database seeder
    │   ├── services/            # auth, listing, build, compatibilityEngine, offer services
    │   └── utils/               # AppError, asyncHandler
    └── tests/                   # 10 unit, integration & E2E test suites (100 tests)
```

---

## 8. MongoDB Collections

| Collection | Model | Key Fields | Indexes & Integrity Rules |
| :--- | :--- | :--- | :--- |
| `users` | `User` | `fullName`, `email`, `passwordHash` (`select: false`), `role` (`buyer`/`seller`/`admin`), `phone`, `city`, `isActive` | Unique index on `email`; index on `city`; `toJSON` strips `passwordHash`. |
| `listings` | `Listing` | `sellerId` (ref `User`), `title`, `category` (6 enums), `brand`, `condition`, `price` (min 500 PKR), `description`, `specs` (`socket`, `memoryType`, `capacityGB`, `tdpWatts`, `wattage`, `performanceScore`), `status` (`available`/`reserved`/`sold`/`removed`) | Index on `sellerId`; compound index `{ category: 1, status: 1, price: 1 }`. |
| `savedbuilds` | `SavedBuild` | `userId` (ref `User`), `buildName`, `listingIds` (2–6 refs to `Listing`), `totalPrice`, embedded `compatibilityReport` snapshot | Index on `userId`; immutable snapshot preserves report at save time. |
| `offers` | `Offer` | `listingId` (ref `Listing`), `buyerId` (ref `User`), `sellerId` (ref `User`), `offeredPrice` (min 100 PKR), `message`, `status` (`pending`/`accepted`/`rejected`/`withdrawn`), `respondedAt` | Indexes on `listingId`, `buyerId`, `sellerId`, `{ listingId: 1, status: 1 }`, and a **partial unique index** on `{ listingId: 1, buyerId: 1 }` where `status: 'pending'`. |

---

## 9. REST API Endpoint Documentation

Base URL: `http://localhost:5000/api`

### Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service status, DB connection state, and uptime. |

### Authentication & Admin Users (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register `buyer` or `seller`; returns `{ token, user }`. |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate active account; returns `{ token, user }`. |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile (no `passwordHash`). |
| `GET` | `/api/auth/users` | Admin only | Paginated user listing with `keyword`, `role`, `isActive`, `city` filters *(additional endpoint for Admin UI)*. |
| `PATCH` | `/api/auth/users/:id/status` | Admin only | Activate or deactivate a user account (`{ isActive: boolean }`); blocks self-deactivation. |

### Listings (`/api/listings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/listings` | Public | Search/filter available listings (`keyword`, `category`, `condition`, `minPrice`, `maxPrice`, `socket`, `memoryType`, `city`, `page`, `limit`). |
| `GET` | `/api/listings/:id` | Public | Fetch single non-removed listing with seller `fullName` and `city` (phone excluded). |
| `POST` | `/api/listings` | Seller / Admin | Create a listing with category-aware spec validation. |
| `PUT` | `/api/listings/:id` | Owner / Admin | Partial update of listing fields, specs, or status (also used by Admin moderation to set `status: 'removed'`). |
| `DELETE` | `/api/listings/:id` | Owner / Admin | Soft-delete listing (`status: 'removed'`). |

### PC Builds & Compatibility (`/api/builds`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/builds/validate` | Public | Validate 2–6 available listings; returns `{ parts, totalPrice, compatibilityReport }`. |
| `POST` | `/api/builds` | Authenticated | Validate and save a named build snapshot (`{ buildName, listingIds }`). |
| `GET` | `/api/builds/my` | Authenticated | List all saved builds belonging to the authenticated user. |
| `GET` | `/api/builds/:id` | Owner only | Retrieve a populated saved build with its stored `compatibilityReport` snapshot. |
| `DELETE` | `/api/builds/:id` | Owner only | Permanently delete a saved build. |

### Offers & Negotiation (`/api/offers`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/offers` | Authenticated (Non-owner) | Submit an offer (`listingId`, `offeredPrice`, optional `message`) on an `available` listing. |
| `GET` | `/api/offers/sent` | Authenticated | List offers submitted by current user (optional `?status=`). Phone numbers hidden unless `accepted`. |
| `GET` | `/api/offers/received` | Authenticated | List offers received on current user's listings (optional `?status=&listingId=`). |
| `PATCH` | `/api/offers/:id/respond` | Listing Seller | Accept or reject (`{ action: 'accept' \| 'reject' }`). Accepting reserves listing, rejects competing pending offers, and unlocks phones. |
| `PATCH` | `/api/offers/:id/withdraw` | Offer Buyer | Withdraw a `pending` offer (`status: 'withdrawn'`). |

---

## 10. Compatibility Engine Explanation

Implemented as a pure, deterministic module in `server/src/services/compatibilityEngine.js`, the engine accepts 2–6 listings (at most one per hardware category) and evaluates four ordered rules:

1. **Rule 1 — CPU–Motherboard Socket Compatibility:** Compares normalized uppercase `cpu.specs.socket` against `motherboard.specs.socket`. A mismatch (e.g., `AM4` vs `AM5`) or missing socket raises a **critical issue** (`isCompatible: false`).
2. **Rule 2 — RAM–Motherboard Memory Generation:** Compares `ram.specs.memoryType` against `motherboard.specs.memoryType` (restricted to system memory `DDR4` or `DDR5`; GPU `GDDR6`/`GDDR6X` is ignored). A mismatch raises a **critical issue** (`isCompatible: false`).
3. **Rule 3 — Power Supply Wattage & Headroom:**
   - $\text{Estimated System Wattage} = \text{CPU TDP} + \text{GPU TDP} + 100\text{W (base system overhead)}$
   - $\text{Recommended PSU Wattage} = \max\left(450,\ \lceil \text{Estimated Wattage} \times 1.25 \rceil\right)$
   - If `PSU wattage < Estimated Wattage` → **Critical issue** (`isCompatible: false`).
   - If `Estimated Wattage <= PSU wattage < Recommended PSU Wattage` → **Non-blocking warning** (*Tight PSU headroom*; build remains compatible).
   - If no PSU is selected → **Warning** recommending the minimum wattage.
4. **Rule 4 — CPU–GPU Bottleneck Estimation:** Evaluates relative performance balance (detailed below).

A build is marked `isCompatible: true` if and only if `issues.length === 0`. Warnings (such as missing GPU/PSU or tight PSU headroom) inform the user without falsely marking valid builds incompatible.

---

## 11. Bottleneck Calculation Explanation

When both a `CPU` and `GPU` with valid numeric `performanceScore` values (`1`–`100`) are present, the engine computes:

$$\Delta = \left\vert{}\text{CPU Score} - \text{GPU Score}\right\vert{}$$

| Score Difference ($\Delta$) | Lower Score Component | Resulting `bottleneckStatus` |
| :--- | :--- | :--- |
| CPU or GPU omitted / missing score | N/A | `Incomplete Build` |
| $\Delta \le 15$ | Either | `Balanced` |
| $16 \le \Delta \le 30$ | CPU < GPU | `Minor CPU Bottleneck` |
| $\Delta > 30$ | CPU < GPU | `Severe CPU Bottleneck` |
| $16 \le \Delta \le 30$ | GPU < CPU | `Minor GPU Bottleneck` |
| $\Delta > 30$ | GPU < CPU | `Severe GPU Bottleneck` |

---

## 12. Authentication and RBAC

- **Password Security:** Passwords require at least 8 characters and are hashed with `bcrypt` (`10` salt rounds). `passwordHash` has `select: false` on the Mongoose schema and is explicitly stripped in `User.toJSON` and `sanitizeUser()`.
- **JWT Verification (`verifyJWT`):** Extracts `Authorization: Bearer <token>`, verifies signature and expiry with `process.env.JWT_SECRET`, and queries MongoDB for the user's current `_id`, `role`, and `isActive` flag. Forged JWT role claims are ignored, and deactivated accounts (`isActive: false`) immediately receive `401 Unauthorized` on every protected endpoint.
- **Role-Based Access Control (`authorizeRoles`):**
  - **Guest:** Browse/filter listings, view listing details, run public build compatibility checks (`/api/builds/validate`), register/login.
  - **Buyer:** All guest actions + save/manage builds + submit/withdraw offers + view accepted seller contact info.
  - **Seller:** All buyer actions + create/edit/soft-delete own hardware listings + accept/reject received offers.
  - **Admin:** All actions + edit/moderate any listing (`checkListingOwnershipOrAdmin` override) + list users and activate/deactivate accounts (`GET /api/auth/users`, `PATCH /api/auth/users/:id/status`).

---

## 13. Installation Instructions

### Prerequisites
- **Node.js:** v20.10+ (required for `node --test --test-concurrency=1`)
- **MongoDB:** Local MongoDB Community Server (`mongod` running on `127.0.0.1:27017`) or MongoDB Atlas URI
- **npm:** Included with Node.js

### Clone & Install Dependencies
```bash
git clone [https://github.com/IrtazaWaseem/rigmarket.git](https://github.com/IrtazaWaseem/rigmarket.git)
cd rigmarket

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

---

## 14. Environment Variable Setup

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and configure local values (never commit `.env`):

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rigmarket
MONGO_TEST_URI=mongodb://127.0.0.1:27017/rigmarket_test
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Required only for running `npm run seed`
SEED_ADMIN_EMAIL=admin@rigmarket.demo
SEED_ADMIN_PASSWORD=replace_with_dev_admin_password
SEED_ADMIN_NAME=RigMarket Admin
SEED_ADMIN_PHONE=0300-0000001
SEED_ADMIN_CITY=Islamabad
SEED_DEMO_PASSWORD=replace_with_dev_demo_password
```

### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:

```env
VITE_API_BASE_URL=/api
```
*(In development, Vite proxies `/api` requests automatically to `http://localhost:5000` via `client/vite.config.js`.)*

---

## 15. Database Seed Instructions

Ensure MongoDB is running and `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, and `SEED_DEMO_PASSWORD` (minimum 8 characters) are set in `server/.env`:

```bash
cd server
npm run seed
```

The seed script is **idempotent** (safe to run repeatedly without duplicating accounts, listings, or offers) and refuses to run in production or against a test database. It seeds:
- **7 users:** 1 Admin, 3 Sellers (`Islamabad`, `Lahore`, `Karachi`), 3 Buyers (`Islamabad`, `Rawalpindi`, `Lahore`)
- **20 available listings:** 4 CPUs (AM4/AM5), 4 GPUs, 3 Motherboards (DDR4/DDR5), 3 RAM kits (DDR4/DDR5), 4 PSUs (350W–850W), 2 Storage drives
- **4 pending offers** (including 3 competing offers on the `Zotac GeForce RTX 3080 10GB Trinity OC`)
- **1 saved build** (`Balanced 1440p AM5 Rig (Demo)`)

---

## 16. Frontend Startup Instructions

```bash
cd client
npm run dev
```
- Development URL: `http://localhost:5173` (enforced via `strictPort: true`)
- Production build verification: `npm run build` (outputs to `client/dist/`)

---

## 17. Backend Startup Instructions

```bash
cd server

# Development mode (auto-reload with nodemon)
npm run dev

# Production mode
npm start
```
- API URL: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

---

## 18. Testing Instructions

Automated tests run against the isolated `rigmarket_test` database (`MONGO_TEST_URI`) and **do not modify** your seeded `rigmarket` development database:

```bash
# Run all 10 backend test suites (100 unit, integration, and E2E tests)
cd server
npm test

# Verify frontend production compilation
cd ../client
npm run build
```

Test coverage includes:
- `foundation.test.js` (11) — Health check, CORS, Helmet, JSON limits, central error handler
- `models.test.js` (11) — All 4 schemas, enums, validators, indexes, populate
- `authMiddleware.test.js` (15) — JWT verification, inactive/forged tokens, RBAC, ownership
- `authRoutes.test.js` (6) — Register, login, `/me`, rate limiting
- `listingRoutes.test.js` (5) — CRUD, category specs, search/city filters, soft delete
- `compatibilityEngine.test.js` (21) — All 4 compatibility rules, boundaries, partial & malformed inputs
- `buildRoutes.test.js` (13) — Public validation, saved build lifecycle, ownership & conflict checks
- `offersAndAdmin.test.js` (8) — Offer lifecycle, concurrent accept guards, admin moderation
- `e2eJourney.test.js` (7) — Complete 7-scenario end-to-end user journeys
- `testDb.test.js` (3) — Isolated test DB safety guards

A ready-to-import Postman collection is also included at `server/postman/RigMarket.postman_collection.json`.

---

## 19. Known Limitations

1. **Standalone MongoDB Concurrency:** Local standalone `mongod` does not support multi-document ACID transactions. Offer acceptance uses a single-document atomic conditional update (`Listing.status: 'available' -> 'reserved'`) combined with explicit compensating rollbacks on downstream failure, plus a partial unique index to block duplicate pending offers.
2. **Offline Payment Model:** RigMarket coordinates price negotiation and phone-number exchange after acceptance, but actual payment and hardware handover occur offline between buyer and seller (no escrow or dispute settlement).
3. **In-Memory Rate Limiting:** `express-rate-limit` stores counters in Node.js memory (sufficient for single-instance deployment; multi-instance horizontal scaling would require a shared Redis store).
4. **No WebSockets / Real-Time Push:** Offer and listing status changes refresh on user action or navigation rather than real-time push notifications.
5. **No Frontend Automated Test Runner:** Backend verification has 100 automated tests, while frontend verification currently relies on Vite production builds and manual role-based E2E testing.
6. **Admin Moderation Queue Scope:** `ListingModerationPage` queries `GET /api/listings` (currently `available` listings) so already-reserved or sold items are not displayed in the moderation queue.

---

## 20. Team Contribution Breakdown

| Team Member | Primary Responsibilities |
| :--- | :--- |
| **Muhammad Irtaza Waseem (`FA24-BAI-038`)** | System architecture, Express foundation & security middleware, Mongoose schemas, Compatibility Engine & Saved Builds API, React PC Build Assembler, Offers/Admin integration, seed & E2E test suites |
<<<<<<< HEAD
| **Syed Ali Tallaeem (`FA24-BAI-050`)** | Authentication & RBAC APIs (`authRoutes`, `authService`, JWT/bcrypt), Marketplace Listing CRUD & multi-parameter search/city filtering, React Auth & Marketplace UI |
| **Faisal Nawaz (`FA24-BAI-014`)** | Offer negotiation lifecycle & concurrency handling, Admin moderation APIs & UI (`UserManagementPage`, `ListingModerationPage`), Postman collection & end-to-end QA testing |
=======
| **Faisal Nawaz(`FA24-BAI-014`)** | Authentication & RBAC APIs (`authRoutes`, `authService`, JWT/bcrypt), Marketplace Listing CRUD & multi-parameter search/city filtering, React Auth & Marketplace UI |
| **Syed Ali Tallaeem (`FA24-BAI-050`)** | Offer negotiation lifecycle & concurrency handling, Admin moderation APIs & UI (`UserManagementPage`, `ListingModerationPage`), Postman collection & end-to-end QA testing |
>>>>>>> 5c2abb3 (updated README.md file)

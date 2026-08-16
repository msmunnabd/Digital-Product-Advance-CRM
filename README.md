# 🚀 Digital Product Advance CRM (ডিজিটাল প্রোডাক্ট এডভান্স সি আর এম)

> **Single Source of Truth (SSOT) & Enterprise Architectural Documentation**  
> *Developed by [Md Munna Islam](https://github.com/msmunnabd) — Founder & Lead Developer at [MS Digital Store](http://msdigitalstore.com)*

[![React 19](https://img.shields.io/badge/React-19.0.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.2-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL2](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-4.1-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-6.2.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

---

## 📑 Table of Contents
1. [Project Overview](#1-project-overview)
2. [Executive Summary](#2-executive-summary)
3. [System Architecture](#3-system-architecture)
4. [Complete Folder Structure](#4-complete-folder-structure)
5. [Technology Stack](#5-technology-stack)
6. [Environment Variables](#6-environment-variables)
7. [Installation Guide](#7-installation-guide)
8. [Development Workflow](#8-development-workflow)
9. [Database Documentation & ERD](#9-database-documentation)
10. [Authentication System](#10-authentication-system)
11. [User Roles & Permissions](#11-user-roles--permissions)
12. [API Documentation](#12-api-documentation)
13. [Component Documentation](#13-component-documentation)
14. [Business Logic Documentation](#14-business-logic-documentation)
15. [Feature Inventory](#15-feature-documentation)
16. [Third-Party Integrations](#16-third-party-integrations)
17. [Automation & Scheduled Jobs](#17-automation--scheduled-jobs)
18. [Security Documentation](#18-security-documentation)
19. [Performance Optimization](#19-performance-optimization)
20. [Error Handling System](#20-error-handling-system)
21. [Logging & Monitoring](#21-logging--monitoring)
22. [Testing Documentation](#22-testing-documentation)
23. [Deployment Guide](#23-deployment-guide)
24. [CI/CD Documentation](#24-cicd-documentation)
25. [Troubleshooting Guide](#25-troubleshooting-guide)
26. [Maintenance & Backup Guide](#26-maintenance-guide)
27. [Scaling Strategy](#27-scaling-strategy)
28. [Project Roadmap](#28-roadmap)
29. [Developer Onboarding Guide](#29-developer-onboarding-guide)
30. [PROJECT MEMORY FOR AI AGENTS](#30-project-memory-for-ai-agents)
31. [Coding Standards](#31-coding-standards)
32. [License & Acknowledgements](#32-license--acknowledgements)

---

# 1. Project Overview

| Attribute | Details |
| :--- | :--- |
| **Project Name** | Digital Product Advance CRM (ডিজিটাল প্রোডাক্ট এডভান্স সি আর এম) |
| **Project Type** | Enterprise Full-Stack Web Application (SPA + REST API + Automated Cron) |
| **Primary Domain** | Digital SaaS Subscriptions, Shared Account Licensing, Inventory & Billing Automation |
| **Target Users** | Digital Agencies, SaaS Resellers, Shared Account Vendors, Digital Merchants |
| **Current Version** | `v1.2.0` (Production Release) |
| **Development Status** | Active / Stable Enterprise Standard |
| **Author & Maintainer** | Md Munna Islam ([@msmunnabd](https://github.com/msmunnabd)) |

---

# 2. Executive Summary

Digital Product Advance CRM is an all-in-one business management platform tailored specifically for agencies selling digital services, recurring licenses, shared SaaS accounts, and one-off digital assets. 

### Why It Exists:
Traditional CRMs (e.g., Salesforce, HubSpot) lack built-in workflows for multi-slot shared accounts (e.g., Netflix/ChatGPT/Canva slot distribution), automated expiration reminders, dynamic delivery credential stamps, and localized dual-currency invoicing. This CRM provides an automated bridge between customer management, multi-slot license allocation, live due calculations, and pixel-perfect invoice generation.

---

# 3. System Architecture

```mermaid
graph TB
    subgraph ClientLayer["🖥️ Frontend Client (React 19 + TypeScript + Vite)"]
        UI["Main Application Shell (App.tsx)"]
        Router["Dynamic Lazy Route Loader (React.lazy + Suspense)"]
        EB["Crash-Proof Error Boundary"]
        State["Client State & Context"]
    end

    subgraph APILayer["⚙️ Backend Application (Express.js 5.2 + Node.js 20+)"]
        AuthMid["JWT Authentication Middleware"]
        UploadMid["Multer MIME-Whitelist Storage"]
        CronSvc["Background Automated Cron Service (4h Cycle)"]
        APIRoutes["REST API Endpoints (44 Handlers)"]
    end

    subgraph DataLayer["🗄️ Database & Storage Layer"]
        MySQL[("MySQL 8.0+ Database (Indexed & Normalized)")]
        DiskStorage["Local Encrypted Uploads (/backend/uploads)"]
        SnapshotJSON["Snapshot Fallback Engine (db_snapshot.json)"]
    end

    UI --> Router
    Router --> EB
    EB --> State
    State -->|Authenticated Fetch with Bearer Token| AuthMid
    AuthMid --> APIRoutes
    APIRoutes -->|Persistent Connection Pool (mysql2/promise)| MySQL
    APIRoutes --> UploadMid
    UploadMid --> DiskStorage
    CronSvc -->|Automatic State Mutation| MySQL
    CronSvc --> SnapshotJSON
```

---

# 4. Complete Folder Structure

```txt
Digital-Product-Advance-CRM/
├── .cpanel.yml                   # cPanel automated deployment manifest
├── .gitignore                    # Git tracking ignore rules
├── LICENSE                       # MIT Open-Source License
├── README.md                     # Single Source of Truth (SSOT)
├── package.json                  # Root workspace package orchestrator
├── backend/
│   ├── .env.example              # Template environment variables
│   ├── db.php                    # Legacy PHP PDO/mysqli fallback bridge
│   ├── db_snapshot.json          # Sanitized template demo snapshot
│   ├── package.json              # Backend dependencies (Express, MySQL2, Multer, JWT)
│   ├── server.js                 # Primary Express server & REST API controller
│   ├── config/
│   │   └── db.js                 # Resilient MySQL connection factory & pool
│   ├── middlewares/
│   │   └── auth.js               # JWT bearer token verification middleware
│   ├── migrations/
│   │   └── optimize_database.js  # Automated DB indexing & token migration
│   ├── services/
│   │   └── cronService.js        # Background scheduler for auto-expirations & dues
│   └── uploads/                  # Uploaded logos, stamps, and customer avatars
└── frontend/
    ├── index.html                # Single Page Application HTML entrypoint
    ├── package.json              # Frontend dependencies (React 19, Lucide, Recharts, Vite)
    ├── tsconfig.json             # TypeScript compiler rules & path aliases
    ├── vite.config.ts            # Vite build & Tailwind CSS bundler config
    └── src/
        ├── App.tsx               # Root React application shell & dynamic router
        ├── index.css             # Tailwind CSS & global print stylesheets
        ├── main.tsx              # React 19 DOM root mounting
        ├── types.ts              # Global TypeScript interfaces & enums
        ├── config/
        │   └── api.ts            # API base URL resolution & configuration
        ├── utils/
        │   └── api.ts            # Authenticated fetch wrapper (fetchWithAuth)
        └── components/
            ├── AddPaymentModal.tsx       # Modal for recording customer partial/full payments
            ├── AddProductModal.tsx       # Modal for catalog product definition
            ├── AnalyticsView.tsx         # Revenue charts, category shares & analytics
            ├── BackupView.tsx            # JSON import/export & database backup manager
            ├── CalendarView.tsx          # Subscription renewal calendar
            ├── CreateCustomerModal.tsx   # Modal for adding new customers/suppliers
            ├── CustomerProfileView.tsx   # 360° customer profile, history & active items
            ├── CustomersView.tsx         # Customer directory with search & filters
            ├── DashboardView.tsx         # High-level business overview & KPIs
            ├── ErrorBoundary.tsx         # Component crash-protection guard
            ├── Header.tsx                # Global topbar, search, and profile actions
            ├── InventoryView.tsx         # Shared accounts & slot distribution manager
            ├── InvoiceSettingsView.tsx   # Invoice customization & seal manager
            ├── InvoiceTemplate.tsx       # Pixel-perfect A4 invoice print engine
            ├── InvoicesView.tsx          # Invoices directory & creation hub
            ├── LoginView.tsx             # Secure admin authentication screen
            ├── MasterProductEditModal.tsx# Unified product & subscription editing modal
            ├── NotificationDrawer.tsx    # Slide-over renewal notification center
            ├── OrdersView.tsx            # One-off orders & digital sales list
            ├── ProductCatalogView.tsx    # Master product & pricing catalog
            ├── PublicInvoiceView.tsx     # Token-secured public customer invoice view
            ├── QuickActionModal.tsx      # Shortcut launcher for common tasks
            ├── ReportsView.tsx           # Financial & exportable reports
            ├── SettingsView.tsx          # Company profile & system configuration
            ├── Sidebar.tsx               # Collapsible dark/light navigation menu
            └── SubscriptionsView.tsx     # Recurring SaaS subscriptions hub
```

---

# 5. Technology Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `^19.0.1` | Reactive UI component tree & Virtual DOM |
| **Language** | TypeScript | `~5.8.2` | End-to-end static type safety |
| **Bundler & Dev Server** | Vite | `^6.2.3` | Ultra-fast HMR and optimized production bundling |
| **Styling** | Tailwind CSS | `^4.1.14` | Modern responsive utility-first design system |
| **Icons** | Lucide React | `^0.546.0` | Crisp, scalable SVG vector iconography |
| **Charts** | Recharts | `^3.10.1` | Interactive SVG revenue & analytics visualization |
| **Backend Framework** | Express.js | `^5.2.1` | Lightweight REST API server |
| **Database Driver** | MySQL2 | `^3.23.3` | High-performance Promise-based MySQL interface |
| **Security** | JSON Web Token (JWT) | `^9.0.2` | Stateless bearer token session management |
| **Encryption** | BcryptJS | `^3.0.3` | Salted hashing for administrator credentials |
| **File Storage** | Multer | `^1.4.5` | Multipart form data and file upload filtering |
| **Automation** | Native Node Timers | Built-in | Periodic cron-like task scheduling |

---

# 6. Environment Variables

Create `.env` inside `/backend`:

```env
PORT=3000
DB_HOST=server.webfastdns.com
DB_USER=msdigita_crm
DB_PASSWORD=your_secure_password
DB_NAME=msdigita_crm
JWT_SECRET=super_secret_crm_jwt_key_2026
```

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3000` | Express HTTP server listener port |
| `DB_HOST` | **Yes** | `localhost` | MySQL Server hostname or remote IP |
| `DB_USER` | **Yes** | `root` | MySQL database username |
| `DB_PASSWORD` | **Yes** | `""` | MySQL database user password |
| `DB_NAME` | **Yes** | `msdigita_crm` | MySQL database name |
| `JWT_SECRET` | **Yes** | `default_secret` | 256-bit cryptographically secure key for signing JWTs |

---

# 7. Installation Guide

### Step 1: Clone Repository
```bash
git clone https://github.com/msmunnabd/Digital-Product-Advance-CRM.git
cd Digital-Product-Advance-CRM
```

### Step 2: Configure & Launch Backend
```bash
cd backend
cp .env.example .env
# Update .env with your MySQL credentials
npm install
node server.js
```

### Step 3: Launch Frontend
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Default Admin Login: `admin` / `123456`.

---

# 8. Development Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin User
    participant FE as React Frontend (SPA)
    participant BE as Express REST API
    participant DB as MySQL Database
    participant CRON as Background Cron Service

    Admin->>FE: Enters credentials on /login
    FE->>BE: POST /api/login {username, password}
    BE->>DB: Query admin user & verify bcrypt hash
    DB-->>BE: User Record
    BE-->>FE: Return JWT Token
    FE->>FE: Store token in localStorage ('crm_token')

    Admin->>FE: Opens Customer Profile & Adds Subscription
    FE->>BE: POST /api/subscriptions (with Bearer Token)
    BE->>DB: INSERT into subscriptions & UPDATE service_accounts used_slots
    BE->>DB: Recalculate customer due_amount in atomic transaction
    DB-->>BE: Success
    BE-->>FE: Return updated Customer & Subscription payload

    loop Every 4 Hours
        CRON->>DB: Check expired subscriptions (renewal_date < NOW())
        CRON->>DB: Mark status = 'EXPIRED' / 'DUE SOON'
        CRON->>DB: Auto-sync customer due balances
    end
```

---

# 9. Database Documentation

```mermaid
erDiagram
    CUSTOMERS ||--o{ CUSTOMER_CONTACTS : has
    CUSTOMERS ||--o{ SUBSCRIPTIONS : owns
    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ PAYMENTS : pays
    SERVICE_ACCOUNTS ||--o{ ACCOUNT_ASSIGNMENTS : assigns
    SERVICE_ACCOUNTS ||--o{ SUBSCRIPTIONS : allocates
    CUSTOMERS ||--o{ ACCOUNT_ASSIGNMENTS : assigned_to

    CUSTOMERS {
        varchar(50) id PK
        varchar(255) name
        enum type "Customer, Supplier"
        varchar(255) facebook
        varchar(255) website
        text address
        decimal total_spent
        decimal due_amount
        enum status "Active, Due, Inactive"
        varchar(255) avatar_url
    }

    CUSTOMER_CONTACTS {
        int id PK
        varchar(50) customer_id FK
        enum contact_type "phone, email"
        varchar(255) contact_value
    }

    SUBSCRIPTIONS {
        varchar(50) id PK
        varchar(64) share_token UK
        varchar(50) customer_id FK
        varchar(255) service_name
        date activation_date
        date renewal_date
        decimal amount
        decimal paid_amount
        decimal due_amount
        enum status "ACTIVE, DUE SOON, EXPIRED, CANCELLED"
        varchar(255) assigned_email
    }

    ORDERS {
        varchar(50) id PK
        varchar(64) share_token UK
        varchar(50) customer_id FK
        varchar(255) product_name
        decimal amount
        decimal paid_amount
        decimal due_amount
        enum payment_status "Paid, Partial, Unpaid, Refunded"
        varchar(50) delivery_status
        date date
    }

    SERVICE_ACCOUNTS {
        varchar(50) id PK
        varchar(255) email
        varchar(100) platform
        int total_slots
        int used_slots
        date renewal_date
        enum status "Active, Suspended, Expired"
    }
```

---

# 10. Authentication System

* **Strategy:** Stateless JSON Web Tokens (`jsonwebtoken`).
* **Storage:** Client-side `localStorage` (`crm_token`).
* **Route Protection:** All `/api/*` endpoints (except public token-based invoice view and login) require `Authorization: Bearer <token>`.
* **Password Hashing:** Passwords salted and hashed with `bcryptjs` (cost factor 10).

---

# 11. User Roles & Permissions

| Permission / Action | Administrator | Public Customer (Token Link) |
| :--- | :---: | :---: |
| **Manage Customers & Suppliers** | ✅ Full Access | ❌ Blocked |
| **Create & Edit Subscriptions** | ✅ Full Access | ❌ Blocked |
| **Manage Inventory & Slots** | ✅ Full Access | ❌ Blocked |
| **Record Payments & Dues** | ✅ Full Access | ❌ Blocked |
| **Modify Company Settings** | ✅ Full Access | ❌ Blocked |
| **View Shared Invoice** | ✅ Full Access | ✅ Read-Only (via secure `share_token`) |

---

# 12. API Documentation

### Public Endpoints
* `POST /api/login`: Authenticate admin credentials and issue JWT.
* `GET /api/verify-token`: Validate active session token.
* `GET /api/invoices/share/:token`: Public read-only invoice renderer.
* `GET /api/invoice-data/:id`: Fetch invoice payload by order/subscription ID or share token.
* `POST /api/upload`: Upload image avatars, logos, or custom seals.

### Customer Management
* `GET /api/customers`: Retrieve all customers with contact numbers, emails, and balances.
* `POST /api/customers`: Create a new customer or supplier.
* `GET /api/customers/:id`: Fetch complete customer profile by ID.
* `PUT /api/customers/:id`: Update customer details.
* `DELETE /api/customers/:id`: Delete customer with transaction safety.
* `POST /api/customers/bulk-delete`: Bulk delete selected customer records.

### Subscriptions & Inventory
* `GET /api/subscriptions`: List all active/expired subscriptions.
* `POST /api/subscriptions`: Create subscription and update inventory slot usage.
* `PUT /api/subscriptions/:id`: Update subscription status, dates, or pricing.
* `DELETE /api/subscriptions/:id`: Delete subscription and free assigned inventory slot.
* `GET /api/available-slots`: Fetch available service slots grouped by platform.
* `GET /api/service-accounts`: List master inventory accounts and slot utilization.
* `POST /api/service-accounts`: Add master service account.
* `PUT /api/service-accounts/:id`: Update master account credentials or slots.

### Orders & Invoicing
* `GET /api/orders`: List all one-off digital orders.
* `POST /api/orders`: Create new order and auto-generate invoice.
* `PUT /api/orders/:id`: Update order item or payment status.
* `GET /api/company-settings`: Fetch invoice branding, currency, seals, and stamps.
* `PUT /api/company-settings`: Save updated company metadata and invoice seal controls.

---

# 13. Component Documentation

```mermaid
graph TD
    App["App.tsx (Main Shell)"]
    App --> Sidebar["Sidebar.tsx"]
    App --> Header["Header.tsx"]
    App --> EB["ErrorBoundary.tsx"]

    EB --> Dash["DashboardView.tsx"]
    EB --> Cust["CustomersView.tsx"]
    EB --> CustProf["CustomerProfileView.tsx"]
    EB --> Subs["SubscriptionsView.tsx"]
    EB --> Inv["InventoryView.tsx"]
    EB --> Orders["OrdersView.tsx"]
    EB --> Invoices["InvoicesView.tsx"]
    EB --> InvoiceSettings["InvoiceSettingsView.tsx"]
    EB --> Analytics["AnalyticsView.tsx"]
    EB --> Settings["SettingsView.tsx"]

    CustProf --> MasterModal["MasterProductEditModal.tsx"]
    CustProf --> InvoiceModal["InvoiceTemplate.tsx"]
    Invoices --> InvoiceModal
```

---

# 14. Business Logic Documentation

### 1. Dual-Balance Synchronization Logic:
Customer balance is tracked via `due_amount` and `total_spent`. Whenever a subscription, order, or payment is created/updated/deleted:
$$\text{Customer Due} = \sum (\text{Order Amount} - \text{Order Paid}) + \sum (\text{Subscription Amount} - \text{Subscription Paid}) - \sum (\text{Unallocated Payments})$$

### 2. Auto-Renewal & Expiration Workflow:
* **`ACTIVE`:** `renewal_date > (today + 5 days)`
* **`DUE SOON`:** `today <= renewal_date <= (today + 5 days)`
* **`EXPIRED`:** `renewal_date < today`

---

# 15. Feature Documentation

1. **360° Customer Profile:** View all active subscriptions, past orders, financial balances, contact methods, and audit timelines in one dashboard.
2. **Master Inventory Slot Hub:** Allocate multi-user licenses (e.g. 5-slot accounts) to different customers while preventing over-allocation.
3. **Advanced Invoice Printing Engine:** Pixel-perfect A4 printing with customizable watermark, signature, company seals with rotation (-45° to +45°) and size controls.
4. **Instant WhatsApp Integration:** One-click customer reminders and invoice dispatch directly to customer WhatsApp numbers (`https://wa.me/...`).

---

# 16. Third-Party Integrations

* **WhatsApp Direct API:** Deep-linked direct message generator for payment reminders and credentials.
* **Shields.io & Badges:** Live status badges and dynamic shields.
* **Google Fonts:** Plus Jakarta Sans & Inter typographic styling.

---

# 17. Automation & Scheduled Jobs

The background scheduler (`backend/services/cronService.js`) runs periodically every 4 hours:
1. Scans all subscriptions in MySQL.
2. Marks subscriptions past renewal date as `EXPIRED`.
3. Marks subscriptions due within 5 days as `DUE SOON`.
4. Re-calculates and persists total customer due balances.

---

# 18. Security Documentation

* **JWT Verification:** Mandatory on all mutation routes.
* **File Upload Guard:** Strictly permits only image MIME types (`JPEG`, `PNG`, `WebP`, `SVG`, `GIF`) with a 5MB threshold.
* **SQL Injection Prevention:** 100% parameterized SQL prepared statements via `mysql2/promise`.
* **Public Link Protection:** Secure 64-character cryptographic tokens (`crypto.randomBytes(32).toString('hex')`) instead of sequential database IDs.

---

# 19. Performance Optimization

* **Code Splitting & Lazy Loading:** Core views lazy-loaded via `React.lazy()`, reducing initial bundle size to **287 kB (83 kB gzipped)**.
* **Database Indexes:** B-Tree composite indexes on `orders(customer_id, date)`, `subscriptions(customer_id, renewal_date, status)`, and `payments(customer_id, date)`.
* **Connection Resiliency:** Dedicated connection pool manager preventing MySQL connection exhaustion.

---

# 20. Error Handling System

* **Frontend Protection:** Global `<ErrorBoundary>` catches render crashes and offers instant application reload without losing state.
* **Backend Resilience:** Express async try/catch blocks with JSON error payloads (`{ error: "Detailed error message" }`) and HTTP 400/401/403/404/500 status codes.

---

# 21. Logging & Monitoring

* **Console Logging:** Formatted startup logs, cron execution milestones, and database pool status.
* **HTTP Error Reporting:** Detailed terminal error stacks during failed database queries or unauthorized token attempts.

---

# 22. Testing Documentation

### Lint & Type Check:
```bash
cd frontend
npm run lint # Runs tsc --noEmit
```

### Production Build Validation:
```bash
cd frontend
npm run build # Validates full Vite rollup bundle
```

---

# 23. Deployment Guide

### Deployment on cPanel / Shared Hosting:
1. Build frontend: `cd frontend && npm run build` (outputs to `dist/`).
2. Upload `backend/` files to cPanel `Node.js App` root.
3. Upload `dist/` contents to `public_html/`.
4. Add `.cpanel.yml` for automated git deployment.

### Deployment on Ubuntu VPS (Nginx + PM2):
```bash
# Backend with PM2
cd /var/www/crm/backend
pm2 start server.js --name "ms-digital-crm"
pm2 save

# Nginx reverse proxy configuration
# Proxy /api to http://localhost:3000
# Serve / directly from frontend/dist
```

---

# 24. CI/CD Documentation

The repository is configured for automated sync with GitHub (`main` branch). Production changes can be pushed via:
```bash
git push origin main
```

---

# 25. Troubleshooting Guide

| Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **Database Connection Refused** | Incorrect host/credentials in `.env` | Verify `DB_HOST`, `DB_USER`, `DB_PASSWORD` in `backend/.env`. |
| **401 Unauthorized on API** | Missing or expired JWT token | Re-login via `/login` to generate a fresh bearer token. |
| **CORS Error on Local Dev** | Frontend origin mismatch | Ensure backend CORS origin is configured to allow `http://localhost:5173`. |
| **Images not loading** | Upload directory missing | Backend automatically creates `backend/uploads/` on boot. |

---

# 26. Maintenance Guide

* **Database Backups:** Export full SQL dump weekly via phpMyAdmin or `mysqldump -u <user> -p msdigita_crm > backup.sql`.
* **JSON Snapshots:** Use the built-in **Backup & Restore** view inside the CRM to export live JSON snapshots of customers, products, and subscriptions.

---

# 27. Scaling Strategy

* **Horizontal Scaling:** Stateless JWT design allows multiple Express instances behind an Nginx or AWS ALB load balancer.
* **Database Scaling:** Read replicas for analytics queries (`/api/analytics`, `/api/dashboard/stats`).
* **CDN Caching:** Static frontend assets (`/dist`) can be cached via Cloudflare Edge CDN.

---

# 28. Roadmap

- [x] Full-Stack MySQL & Express Backend
- [x] Code-Splitting & React 19 Upgrade
- [x] Automated Background Cron Lifecycle Scheduler
- [x] Dynamic Seal & Stamp Engine with Rotation/Size Controls
- [ ] Multi-Admin Role-Based Access Control (RBAC)
- [ ] Automated SMS Gateway Integration (Twilio / BulkSMSBD)
- [ ] Automated bKash / Nagad / SSLCommerz Payment Gateway Webhook

---

# 29. Developer Onboarding Guide

1. **Prerequisites:** Node.js v20+, MySQL 8.0+, Git.
2. **Setup:** Run `npm install` in both `backend` and `frontend`.
3. **Database:** Import initial schema from `backend/setup.php` or run backend migration.
4. **Start:** Run `node backend/server.js` and `npm run dev` in `frontend`.

---

# 30. PROJECT MEMORY FOR AI AGENTS

> **CRITICAL ARCHITECTURAL CONTEXT FOR AI CODING AGENTS (ChatGPT, Claude, Gemini, Cursor, Devin, Trae, Roo Code):**

1. **Tech Stack Constraints:**
   - Frontend: **React 19 + TypeScript + Vite + Tailwind CSS**. Do NOT use class components for new views; use functional components with hooks.
   - Backend: **Express.js + mysql2/promise**. Always use parameterized queries (`conn.execute(sql, [params])`).
2. **Database Single Source of Truth:**
   - The live database is MySQL (`msdigita_crm`).
   - `backend/db_snapshot.json` is a sanitized fallback template and MUST NOT contain live customer passwords or personal data.
3. **Dual Balance Calculation Rule:**
   - When updating orders or subscriptions, customer `due_amount` must always be recalculated to prevent calculation drift.
4. **Token Security:**
   - All shared invoice URLs must use `share_token`, never expose internal auto-increment IDs in public URLs.

---

# 31. Coding Standards

* **TypeScript:** Strict type checking (`tsc --noEmit` must pass with 0 errors).
* **Formatting:** Clean 2-space indentation, descriptive PascalCase for React components and camelCase for hooks and utilities.
* **Git Commits:** Conventional Commits standard (`feat:`, `fix:`, `docs:`, `perf:`, `refactor:`).

---

# 32. License & Acknowledgements

This project is open-source software licensed under the **[MIT License](LICENSE)**.

Developed with ❤️ by **[Md Munna Islam](https://github.com/msmunnabd)**  
*Founder & Lead Engineer — [MS Digital Store](http://msdigitalstore.com)*

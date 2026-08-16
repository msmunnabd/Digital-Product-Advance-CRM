<div align="center">

# 💎 MS Digital CRM
### **Enterprise-Grade Customer Relationship & Digital Subscription Management System**

[![React](https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![NodeJS](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

<p align="center">
  <b>A modern, high-performance CRM tailored for digital service providers, SaaS resellers, and subscription-based digital businesses.</b><br>
  Manage customer relationships, shared master account slots, automated billing, branded PDF invoices, WhatsApp reminders, and real-time revenue analytics in one unified dashboard.
</p>

[Explore Features](#-core-features) • [Installation Guide](#-quick-start--installation) • [Deployment](#-production-deployment-cpanel--vps) • [API Documentation](#-api-endpoints-overview)

---

</div>

## 📌 Project Overview

**MS Digital CRM** is an end-to-end full-stack business management application built specifically for businesses selling digital products, tools, and recurring subscription accounts (such as ChatGPT, Google AI Pro, YouTube Premium, Netflix, Prime Video, Adobe Suite, etc.).

It solves the real-world complexity of **slot inventory management**, **subscription lifecycle tracking**, **multi-contact customer records**, **instant invoice generation**, and **automated payment tracking**.

---

## ✨ Core Features

### 👥 1. 360° Customer Profile Management
- **Comprehensive Customer Records**: Name, address, type, tags, social handles, and notes.
- **Multi-Phone & Multi-Email Architecture**: Record multiple phone numbers and email addresses per customer with primary/secondary designations.
- **1-Click WhatsApp Chat**: Instant dynamic WhatsApp redirection pre-filled with customer details and personalized greetings.
- **Financial Metric Cards**: Real-time calculated **Total Spent**, **Active Subscriptions**, and **Due Balance** updated on the fly.
- **Full History**: Tabbed overview and complete chronological timeline of subscriptions, lifetime purchases, and payments.

### 🔄 2. Advanced Subscription & Renewal Tracking
- **Lifecycle Engine**: Automatically manages subscriptions through statuses: `ACTIVE`, `DUE SOON`, `EXPIRED`, and `CANCELLED`.
- **Accurate Expiry Countdowns**: Visual badges highlighting upcoming renewals and expired services.
- **Credential & Slot Linking**: Assign customer subscriptions directly to inventory slots or custom credentials with auto-fill capabilities.
- **Partial & Due Tracking**: Full financial tracking per subscription with `amount`, `paid_amount`, and `due_amount`.

### 📦 3. Master Accounts & Slot Inventory
- **Multi-Slot Account Management**: Manage shared master accounts (e.g., a 5-slot ChatGPT Team or 4-slot streaming account).
- **Auto Slot Calculation**: Real-time monitoring of total slots, occupied slots, available slots, and renewal deadlines.
- **Instant Slot Assignment & Release**: Assign a customer to a specific slot with 1-click, or unassign and reallocate on customer expiration.

### 📑 4. Master Product Catalog
- **Unified Catalog**: Master product registry with product types (`Subscription` vs `One-Time Software`).
- **Direct Image & Icon Uploads**: Built-in file upload handler saving to CDN/local storage with instant URL linking.
- **Global Data Synchronization**: Catalog changes immediately synchronize with invoice creation, account auto-complete, and customer assignment modals.

### 🧾 5. Dynamic Invoice Engine & PDF Generation
- **A4 Branded Invoices**: Pixel-perfect digital invoice template customizable with company logo, signatures, and theme colors.
- **Payment Status Logic**: Auto-evaluates payment state to render official **PAID** (green), **PARTIAL** (amber), or **UNPAID** (red) stamps.
- **Credential Display**: Safely presents subscription email / account credentials directly under the product item.
- **Shareable Public Invoice URLs**: Generates unique web links (e.g. `/invoice/:id`) for customers to view and download invoices anywhere without logging in.
- **1-Click PDF Printing**: Clean print CSS stylesheet tailored for single-page A4 PDF export.

### 📊 6. Analytics & Dashboard Intelligence
- **Key Performance Indicators**: Total Customers, Active Subscriptions, Monthly Revenue, and Outstanding Due Balances.
- **Interactive Revenue Charts**: Visual financial breakdown and service distributions.
- **Global Search & Quick Actions**: Search across customers, phone numbers, emails, and products from anywhere.

### ✉️ 7. Automated Email & Notifications
- **Nodemailer SMTP Integration**: Sends automated HTML invoices, payment receipts, and expiration reminder emails directly to customers.
- **Customizable Email Templates**: Edit company branding, footer notes, and reminder schedules from the settings panel.

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, TailwindCSS, Lucide Icons, Recharts |
| **Backend** | Node.js, Express.js REST API, Multer (File Uploads), Nodemailer |
| **Authentication** | JWT (JSON Web Tokens), Bcrypt.js Password Hashing |
| **Database** | MySQL (Connection Pooling with `mysql2/promise`) |
| **Deployment** | cPanel Git Version Control (`.cpanel.yml`), VPS / PM2 / Nginx |

---

## 📂 Project Directory Structure

```plaintext
MS-DIGITAL-CRM/
├── .cpanel.yml              # Automated cPanel deployment rules
├── .gitignore               # Ignored dependencies, .env, and caches
├── README.md                # Master Documentation
│
├── backend/                 # Node.js & Express REST API Server
│   ├── config/              # Database connection & pooling config
│   │   └── db.js
│   ├── middlewares/         # JWT Authentication & Authorization
│   │   └── auth.js
│   ├── uploads/             # Media storage for logos & avatars
│   ├── server.js            # Main Express application & API routes
│   ├── package.json         # Backend dependencies
│   └── .env                 # Server & Database environment variables (Private)
│
└── frontend/                # React 19 + TypeScript + Vite UI
    ├── src/
    │   ├── components/      # Modular React Views & Modals
    │   │   ├── CustomerProfileView.tsx     # Full customer dashboard
    │   │   ├── CustomersView.tsx           # Customer directory & filters
    │   │   ├── DashboardView.tsx           # Analytics & KPI overview
    │   │   ├── InventoryView.tsx           # Accounts & Slots inventory
    │   │   ├── InvoicesView.tsx            # Invoice management & creator
    │   │   ├── InvoiceTemplate.tsx         # Branded A4 Invoice Template
    │   │   ├── PublicInvoiceView.tsx       # Shareable customer invoice page
    │   │   ├── ProductCatalogView.tsx      # Master product catalog CRUD
    │   │   ├── SettingsView.tsx            # Company branding & SMTP settings
    │   │   └── QuickActionModal.tsx        # Global fast action launcher
    │   ├── types.ts         # Global TypeScript interfaces & data models
    │   ├── App.tsx          # Main React Application coordinator
    │   └── main.tsx         # React root entrypoint
    ├── vite.config.ts       # Vite build configuration
    ├── package.json         # Frontend dependencies
    └── index.html           # Single Page Application HTML shell
```

---

## 🚀 Quick Start & Installation

Follow these steps to run the CRM locally on your development machine:

### 1. Prerequisites
- **Node.js**: v18.x or higher installed ([Download Node.js](https://nodejs.org/))
- **MySQL**: MySQL Server 8.x or remote MySQL database access
- **Git**: Git command line tool installed

### 2. Clone the Repository
```bash
git clone https://github.com/msmunnabd/CRM.git
cd CRM
```

### 3. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   npm install
   ```
2. Create a `.env` file inside `backend/` with your credentials:
   ```env
   PORT=3001
   DB_HOST=your_mysql_host
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=your_database_name
   JWT_SECRET=your_jwt_super_secret_key_2026
   ```
3. Start the backend server:
   ```bash
   node server.js
   ```
   *Backend will start on `http://localhost:3001`.*

### 4. Frontend Setup
1. Open a new terminal and navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite dev server:
   ```bash
   npm run dev
   ```
   *Frontend will launch at `http://localhost:3000`.*

---

## 🌐 Production Deployment (cPanel / Subdomain)

Deploying to **`crm.msdigitalstore.com`** or any cPanel hosting is streamlined with Git Version Control:

### Step 1: Frontend Build
```bash
cd frontend
npm run build
```

### Step 2: cPanel Git™ Version Control
1. In cPanel, navigate to **Git™ Version Control** ➔ **Create**.
2. **Clone URL**: `https://github.com/msmunnabd/CRM.git`
3. **Repository Path**: `crm.msdigitalstore.com` (or your subdomain directory).
4. Click **Create**.

### Step 3: cPanel Setup Node.js App
1. Go to **Setup Node.js App** ➔ **Create Application**.
2. **Node.js Version**: `20.x` or `22.x`
3. **Application Mode**: `Production`
4. **Application Root**: `crm.msdigitalstore.com`
5. **Application Startup File**: `backend/server.js`
6. Click **Create** ➔ click **Run NPM Install** ➔ click **Restart**.

---

## 🔌 API Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/login` | Authenticate user & issue JWT token |
| `GET` | `/api/customers` | Fetch all customer records with contacts |
| `POST` | `/api/customers` | Create a new customer profile |
| `PUT` | `/api/customers/:id` | Update customer information |
| `GET` | `/api/subscriptions` | Retrieve all active/expired subscriptions |
| `POST` | `/api/subscriptions` | Create subscription and assign slot |
| `GET` | `/api/service-accounts` | List master accounts and slot allocations |
| `POST` | `/api/service-accounts` | Add a new master inventory account |
| `GET` | `/api/products` | Get master product catalog items |
| `POST` | `/api/products` | Create a new catalog product |
| `POST` | `/api/upload` | Upload avatar, product icon, or company logo |
| `GET` | `/api/invoice-data/:id` | Public invoice data resolver |
| `POST` | `/api/send-email` | Dispatch automated invoice or reminder email |

---

## 🛡️ Security Best Practices

- **Strict Environment Isolation**: `.env` and sensitive database credentials are excluded from version control via `.gitignore`.
- **Password Security**: Passwords hashed using industry-standard `bcryptjs` salts.
- **JWT Protection**: Secure API endpoints protected via bearer token validation middleware.
- **Input Sanitization**: Parameterized SQL queries preventing SQL Injection attacks.

---

## 👨‍💻 Author & Support

- **Developed by**: [Md. Munna Islam](https://github.com/msmunnabd)
- **Company**: [MS Digital Store](https://msdigitalstore.com)
- **Email**: `contact@msdigitalstore.com`
- **WhatsApp Support**: `+880 1889-560141`

---

<div align="center">
  <sub>© 2026 MS Digital Store. All Rights Reserved. Built with ❤️ for Digital Entrepreneurs.</sub>
</div>

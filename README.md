# 🚀 Digital Product Advance CRM (ডিজিটাল প্রোডাক্ট এডভান্স সি আর এম)

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Express.js-Backend-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/TailwindCSS-Vite-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" />
</p>

An Enterprise-Grade, High-Performance Customer Relationship Management (CRM) & SaaS Subscription Lifecycle Platform designed for digital product businesses, software agencies, and digital service vendors.

---

## ✨ Key Features & Capabilities

- 🎯 **Customer Profile 360° View:** Complete customer lifecycle management, contact badges, spending analytics, and activity timeline.
- 📦 **Master Product & Inventory Slot Hub:** Manage shared accounts, single slots, auto-availability calculations, and supplier allocations.
- 🔄 **Automated Background Cron Scheduler:** Automatically marks expired SaaS services, updates 5-day warning `DUE SOON` statuses, and syncs live customer balances.
- 🧾 **Dynamic Invoice Engine:** Pixel-perfect A4 printing, custom seal rotation (-45° to +45°) and size controls, dynamic delivery credential stamps, and watermark rendering.
- ⚡ **High Performance & Code-Splitting:** Dynamic `React.lazy()` bundling (>70% bundle reduction) with fallback skeletons and crash-proof `ErrorBoundary` protection.
- 🔒 **Security & Access Control:** JWT-based authentication, MIME-type file upload whitelisting, and secure random hash tokens for public invoice sharing.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS, Lucide Icons, Vite, Recharts |
| **Backend** | Node.js, Express, Multer, JWT, Bcrypt |
| **Database** | MySQL (with optimized composite indexes & transaction atomicity) |
| **Automation** | Node Background Cron Service (Interval & Lifecycle Sync) |

---

## 🚀 Quick Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/msmunnabd/Digital-Product-Advance-CRM.git
cd Digital-Product-Advance-CRM
```

### 2. Configure Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your local MySQL credentials
npm install
node server.js
```

### 3. Run Frontend
```bash
cd ../frontend
npm install
npm run dev
```

---

## 📄 License
This project is licensed under the [MIT License](LICENSE) - see the LICENSE file for details.

Developed with ❤️ by [Md Munna Islam](https://github.com/msmunnabd) (MS Digital Store).

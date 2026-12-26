# CooperativeConnect – AI-Powered Cooperative Service & Worker Management Platform

**CooperativeConnect** is a full-stack React + TypeScript + Node.js/Express web application that runs **100% without any external or local database**. All data is powered by a realistic sample JSON store (`backend/src/data/sampleData.js` persisted to `backend/src/data/runtime-db.json`) plus a browser **LocalStorage** fallback (`frontend/src/services/localApiFallback.ts`).

---

## Core Features

- **Zero Database Setup Required**: No MongoDB, no Mongoose, no Atlas account, and no database credentials needed.
- **Role-Based Authentication & Demo Login**:
  - 1-click Demo Login buttons on `/login` for **Customer**, **Worker**, **Cooperative Society**, and **Admin**, plus `/admin-login`.
  - Registration for Customer, Worker, and Cooperative Society accounts, JWT session auth, `bcryptjs` password hashing, and Forgot/Reset Password workflow.
- **Customer Dashboard (`/customer`)**:
  - **AI Worker Matching**: Weighted compatibility scoring (`Skills 30%`, `Location 20%`, `Availability 20%`, `Experience 10%`, `Rating 10%`, `Workload 10%`) with human-readable match explanations.
  - **Worker Search & Direct Booking**: Filter by skill, city, and minimum rating; inspect profiles & reviews; create and cancel bookings; rate completed jobs; file complaints.
- **Worker Dashboard (`/worker`)**:
  - Toggle availability (`available`, `busy`, `offline`), manage skills, upload profile photos and verification documents, accept/decline/complete bookings, view monthly earnings charts, and reply to reviews.
- **Cooperative Society Dashboard (`/society`)**:
  - Verify worker profiles & documents, run **Fair Work Allocation** (ranked by availability, workload balance, rotation equity, skill fit, and rating), manage cooperative teams, inspect demand forecasts, and export CSV workforce reports.
- **Admin Dashboard (`/admin`)**:
  - Recharts analytics, **AI Demand Forecasting** (monthly demand, 3-month moving average, next-month projection, city supply-demand ratio, workforce planning suggestions), worker verification, user management, complaints, categories, and CSV export.

---

## Exact VS Code Terminal Commands (No Database Required)

Open the project folder (`CooperativeConnect`) in VS Code and run these commands in the integrated terminal:

### 1. Install dependencies (only needed once)
```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

> **Windows PowerShell tip**: If `npm` gives a script execution policy warning, use `npm.cmd` instead (e.g., `npm.cmd run dev`).

### 2. Run the full application (Backend + Frontend)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

### 3. Optional commands
- **Reset sample JSON data back to initial state**:
  ```bash
  npm run reset-data
  ```
- **Run all backend unit & integration tests (no database needed)**:
  ```bash
  npm test
  ```
- **Build production frontend bundle**:
  ```bash
  npm run build
  ```

---

## Demo Login Credentials

All demo accounts work with **1-click login** on `/login` or with password `Password@123`:

| Role | Email | Password | Dashboard Route |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@cooperativeconnect.com` | `Password@123` | `/customer` |
| **Worker** | `worker@cooperativeconnect.com` | `Password@123` | `/worker` |
| **Cooperative Society** | `society@cooperativeconnect.com` | `Password@123` | `/society` |
| **Admin** | `admin@cooperativeconnect.com` | `Password@123` | `/admin` |

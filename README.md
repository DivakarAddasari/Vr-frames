# VR Frames — Luxury Photography & Frames E-commerce Website

A complete, responsive full-stack e-commerce web application built strictly with **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MySQL**. Designed around a refined black, white, and champagne-gold gallery aesthetic.

---

## Features

- **11 Complete Pages**: Home, Products Catalog, Product Details, About Us, Contact Us, Login, Register, Shopping Cart, Checkout, User Dashboard, and Admin Dashboard.
- **8 Frame Categories (16 Sample Products)**: Photo Frames, Wall Frames, Wedding Frames, Family Photo Frames, Collage Frames, Customized Frames, Wooden Frames, and Premium Frames.
- **Live Storefront UX**: Instant search, category chip filtering, sorting, size selection, quantity stepper, toast notifications, responsive mobile drawer, and scroll-reveal animations.
- **Secure REST API & Auth**:
  - `bcryptjs` password hashing (never stores plain-text passwords)
  - JWT Bearer authentication with role-based access control (`customer` / `admin`)
  - Parameterized MySQL queries (`mysql2/promise`) to prevent SQL injection
  - Transactional checkout with stock locking and automatic cart clearing
  - Server-side and client-side input validation with consistent JSON error responses
- **Admin Dashboard**: Add/edit/delete products, view & update customer order statuses, inspect registered users & spending, and manage contact messages.

---

## Project Structure

```text
vr-frames/
├── frontend/
│   ├── index.html             # Home page
│   ├── products.html          # Catalog with search, filters & sort
│   ├── product-details.html   # Size picker, specs & related items
│   ├── about.html             # Brand story & philosophy
│   ├── contact.html           # Validated contact form & FAQ
│   ├── login.html             # Sign in page
│   ├── register.html          # Registration page
│   ├── cart.html              # Persistent MySQL shopping cart
│   ├── checkout.html          # Shipping form & order summary
│   ├── dashboard.html         # Customer orders, profile & password
│   ├── admin.html             # Protected admin console
│   ├── css/
│   │   ├── style.css          # Core black/white/gold design system
│   │   └── pages.css          # Page-specific responsive layouts
│   ├── js/
│   │   ├── api.js             # Central REST API client
│   │   ├── ui.js              # Shared navbar, footer, cards & toasts
│   │   ├── auth.js            # Login & register validation
│   │   ├── home.js            # Categories & featured loader
│   │   ├── products.js        # Search, filter & sort logic
│   │   ├── product-details.js # Details, size & quantity handler
│   │   ├── cart.js            # Cart quantity & removal sync
│   │   ├── checkout.js        # Order placement & confirmation
│   │   ├── contact.js         # Contact form & FAQ accordion
│   │   ├── dashboard.js       # User dashboard & profile editor
│   │   └── admin.js           # Full admin CRUD workspace
│   └── images/                # Cohesive local studio photography
├── backend/
│   ├── server.js              # Express server & static hosting
│   ├── config/
│   │   ├── env.js             # Loads .env settings safely
│   │   └── db.js              # MySQL connection pool
│   ├── middleware/
│   │   ├── auth.js            # JWT verify & requireAdmin guards
│   │   ├── errorHandler.js    # Centralized API error handling
│   │   └── validate.js        # Input validation helpers
│   ├── models/                # Parameterized SQL queries
│   ├── controllers/           # Business logic per feature
│   ├── routes/                # Express REST route definitions
│   └── scripts/
│       └── initDb.js          # One-command schema & seed script
├── database/
│   ├── schema.sql             # 8 relational MySQL tables
│   └── sample-data.sql        # 8 categories & 16 sample products
├── .env.example               # Safe template (no real secrets)
├── .gitignore                 # Excludes .env, node_modules, logs
├── package.json
└── README.md
```

---

## Prerequisites (Windows)

1. **Node.js** (v18 or newer) — check with `node -v`
2. **MySQL Server 8+** (or XAMPP with MySQL running)
3. **Git for Windows** (optional, for GitHub publishing)

---

## Step-by-Step Setup on Windows

### 1. Open the project folder
```powershell
cd "c:\Users\Divakar\OneDrive\Attachments\Desktop\vr frmaes\vr-frames"
```

### 2. Install backend dependencies
```powershell
npm install
```

### 3. Configure your `.env` file
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
Open `.env` and update `DB_USER`, `DB_PASSWORD`, and set a strong random `JWT_SECRET`.

### 4. Create & Seed the MySQL Database (`vr_frames`)
Make sure your MySQL service is running, then run:
```powershell
npm run db:init
```
This script automatically:
- Creates the `vr_frames` database and all 8 tables (`database/schema.sql`)
- Seeds 8 categories and 16 sample frames (`database/sample-data.sql`)
- Creates default testing accounts hashed with `bcryptjs`

*(Alternatively, you can run `database/schema.sql` and `database/sample-data.sql` directly inside MySQL Workbench, then run `npm run db:init` to seed the hashed admin/customer users.)*

### 5. Start the Website
```powershell
npm start
```
Open your browser and visit:
- **Storefront**: `http://localhost:5000`
- **Health Check API**: `http://localhost:5000/api/health`

### Default Testing Credentials (Change after first login!)
- **Admin**: `admin@vrframes.com` / `Admin@12345`
- **Customer**: `customer@vrframes.com` / `Customer@123`

---

## REST API Overview

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & MySQL health status |
| `POST` | `/api/auth/register` | Public | Register a new customer |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/auth/me` | Auth | Current user profile |
| `PUT` | `/api/auth/profile` | Auth | Update profile & address |
| `PUT` | `/api/auth/password` | Auth | Change password |
| `GET` | `/api/categories` | Public | List categories & counts |
| `GET` | `/api/products` | Public | List/filter/sort products |
| `GET` | `/api/products/search?q=...` | Public | Search products |
| `GET` | `/api/products/:id` | Public | Product details & related items |
| `POST` | `/api/products` | Admin | Create product |
| `PUT` | `/api/products/:id` | Admin | Update product |
| `DELETE` | `/api/products/:id` | Admin | Delete product |
| `GET` | `/api/cart` | Auth | View cart & totals |
| `POST` | `/api/cart/items` | Auth | Add frame to cart |
| `PUT` | `/api/cart/items/:itemId` | Auth | Update item quantity |
| `DELETE` | `/api/cart/items/:itemId` | Auth | Remove item from cart |
| `POST` | `/api/orders` | Auth | Place order from cart (transaction) |
| `GET` | `/api/orders/my` | Auth | Current user's orders |
| `GET` | `/api/orders` | Admin | All customer orders |
| `PATCH` | `/api/orders/:id/status` | Admin | Update order status |
| `POST` | `/api/contact` | Public | Submit contact form |
| `GET` | `/api/contact` | Admin | View contact messages |
| `PATCH` | `/api/contact/:id/status` | Admin | Update message status |
| `DELETE` | `/api/contact/:id` | Admin | Delete message |
| `GET` | `/api/admin/stats` | Admin | KPI summary metrics |
| `GET` | `/api/admin/users` | Admin | Registered users list |

---

## Publishing to GitHub

This project is configured for `https://github.com/DivakarAddasari/Vr-frames.git`.

1. Double-check `.env` is ignored and never staged (`git status`).
2. Run these commands inside `vr-frames/`:
```powershell
git init
git add .
git commit -m "Initial commit: VR Frames full-stack e-commerce website"
git branch -M main
git remote add origin https://github.com/DivakarAddasari/Vr-frames.git
git push -u origin main
```

---

## License
MIT

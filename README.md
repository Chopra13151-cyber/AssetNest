# AssetNest 🗂️
### IT Asset Lifecycle Management System
**Sharp Business Systems India (SBSI)**

---

## 📁 Project Structure

```
assetnest/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js       ← MySQL connection
│   │   │   └── schema.sql        ← Run this first in MySQL
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── assetController.js
│   │   │   ├── employeeController.js
│   │   │   ├── importController.js
│   │   │   └── aiController.js
│   │   ├── middleware/
│   │   │   └── auth.js           ← JWT middleware
│   │   └── routes/
│   │       └── index.js          ← All API routes
│   ├── server.js                 ← Entry point
│   └── .env                      ← Your config (edit this)
│
└── frontend/
    └── src/
        ├── context/AuthContext.js
        ├── utils/api.js
        ├── components/Layout/
        │   ├── Layout.js
        │   └── Sidebar.js
        └── pages/
            ├── Auth/Login.js
            ├── Dashboard/Dashboard.js
            ├── Assets/
            │   ├── Assets.js       ← Asset list
            │   ├── AssetDetail.js  ← Single asset + history
            │   ├── AssetForm.js    ← Add/Edit form
            │   └── Handover.js     ← Check-in/Check-out
            ├── Employees/Employees.js
            ├── Alerts/Alerts.js
            ├── Reports/Reports.js
            ├── AI/AIAssistant.js
            └── Admin/Admin.js
```

---

## ⚡ Setup Instructions (Step by Step)

### Step 1 — Install MySQL
Download and install MySQL from https://dev.mysql.com/downloads/installer/
Note your root password during installation.

### Step 2 — Create the Database
Open MySQL Workbench or MySQL command line and run:
```sql
-- Copy everything from backend/src/config/schema.sql and run it
```
This creates the `assetnest` database with all tables and a default admin user.

### Step 3 — Configure Backend
Open `backend/.env` and fill in:
```
DB_PASSWORD=your_mysql_root_password
GEMINI_API_KEY=your_key_from_aistudio.google.com
```

**Get free Gemini API key:**
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy and paste into .env

### Step 4 — Start Backend
```bash
cd backend
npm run dev
```
You should see: `MySQL connected successfully` and `AssetNest server running on port 5000`

### Step 5 — Start Frontend
Open a new terminal:
```bash
cd frontend
npm start
```
Browser opens at http://localhost:3000

### Step 6 — Login
- Email: `admin@sbsi.com`
- Password: `Admin@123`

### Step 7 — Import SBSI Excel Data
1. Go to Admin → Import Excel tab
2. Upload your `Assets_List-updated.xlsx`
3. All 500+ assets get imported automatically

---

## 🔑 Default Login
| Email | Password | Role |
|-------|----------|------|
| admin@sbsi.com | Admin@123 | Admin (full access) |

---

## 🗺️ Pages & Routes
| Route | Page |
|-------|------|
| /dashboard | Main dashboard with charts |
| /assets | All assets with search & filter |
| /assets/new | Add new asset |
| /assets/:id | Asset detail + history |
| /assets/:id/edit | Edit asset |
| /handover | Assign / Return assets |
| /employees | Employee directory |
| /alerts | Warranty & compliance alerts |
| /reports | Generate & export reports |
| /ai | AI assistant (Gemini) |
| /admin | User management + Excel import |

---

## 🛠️ Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6 |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | MySQL 8 |
| Auth | JWT + bcryptjs |
| AI | Google Gemini 1.5 Flash (Free) |
| Excel Import | xlsx (SheetJS) |
| QR Code | qrcode.react |

---

## 📡 API Endpoints
```
POST   /api/auth/login
GET    /api/auth/me
POST   /api/auth/users          (admin only)
GET    /api/auth/users          (admin only)

GET    /api/dashboard/stats
GET    /api/assets              ?type=&status=&city=&search=&page=&limit=
GET    /api/assets/:id
POST   /api/assets
PUT    /api/assets/:id
POST   /api/assets/:id/assign
POST   /api/assets/:id/return
DELETE /api/assets/:id          (admin only)

GET    /api/employees           ?department=&city=&search=
GET    /api/employees/:id
POST   /api/employees
PUT    /api/employees/:id

GET    /api/alerts
POST   /api/import/excel        (admin only)
POST   /api/ai/ask
```

---

## 💡 Common Issues

**MySQL connection fails:**
Make sure MySQL service is running. On Windows: Services → MySQL80 → Start

**Gemini API not working:**
Check your API key in .env. Make sure there are no spaces.

**Excel import shows 0 success:**
Sheet names must contain keywords like "Laptop", "iPad", "Server" etc.

**Frontend shows blank page:**
Make sure backend is running on port 5000 before starting frontend.

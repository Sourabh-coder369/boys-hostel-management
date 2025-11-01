# 🎯 Quick Start - Mac M2

## Prerequisites
```bash
# Install Node.js 18+
brew install node@18

# Verify installation
node --version
npm --version
```

## Clone & Setup (5 minutes)

```bash
# 1. Clone repository
git clone <repository-url>
cd boys-hostel-management

# 2. Backend Setup
cd backend
npm install
cp .env.example .env
npm run seed:demo
npm run dev
```

**✅ Backend running on http://localhost:5000**

**Open NEW Terminal:**

```bash
# 3. Frontend Setup
cd boys-hostel-management/frontend
npm install
npm start
```

**✅ Frontend running on http://localhost:3000**

## Login
- **URL**: http://localhost:3000
- **Email**: admin@hostel.com
- **Password**: admin123

## Troubleshooting

**Port in use?**
```bash
lsof -ti:5000 | xargs kill -9  # Backend
lsof -ti:3000 | xargs kill -9  # Frontend
```

**Reset database?**
```bash
cd backend
rm database/hostel.db
npm run seed:demo
```

## Daily Use

**Start Backend:**
```bash
cd backend
npm run dev
```

**Start Frontend (new terminal):**
```bash
cd frontend
npm start
```

**Stop servers:** Press `Ctrl+C` in each terminal

---

📖 **Full guide**: See `SETUP_MAC.md`
🔧 **Having issues?** Check `GITHUB_SETUP.md`

# 🎯 Quick Start - Mac M2 (MySQL Version)# 🎯 Quick Start - Mac M2



## Prerequisites (10 minutes)## Prerequisites

```bash

### 1. Install Homebrew (if not installed)# Install Node.js 18+

```bashbrew install node@18

/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

```# Verify installation

node --version

### 2. Install Node.jsnpm --version

```bash```

brew install node@18

node --version  # Should be 18+## Clone & Setup (5 minutes)

npm --version

``````bash

# 1. Clone repository

### 3. Install MySQLgit clone <repository-url>

```bashcd boys-hostel-management

# Install MySQL

brew install mysql# 2. Backend Setup

cd backend

# Start MySQL servicenpm install

brew services start mysqlcp .env.example .env

npm run seed:demo

# Secure MySQL installation (set root password)npm run dev

mysql_secure_installation```

# Follow prompts:

# - Set root password (remember this!)**✅ Backend running on http://localhost:5000**

# - Remove anonymous users: Y

# - Disallow root login remotely: Y**Open NEW Terminal:**

# - Remove test database: Y

# - Reload privilege tables: Y```bash

```# 3. Frontend Setup

cd boys-hostel-management/frontend

## Clone & Setup (5 minutes)npm install

npm start

### 1. Clone Repository```

```bash

git clone https://github.com/Sourabh-coder369/boys-hostel-management.git**✅ Frontend running on http://localhost:3000**

cd boys-hostel-management

```## Login

- **URL**: http://localhost:3000

### 2. Backend Setup- **Email**: admin@hostel.com

```bash- **Password**: admin123

cd backend

npm install## Troubleshooting



# Copy environment file**Port in use?**

cp .env.example .env```bash

lsof -ti:5000 | xargs kill -9  # Backend

# Edit .env with your MySQL passwordlsof -ti:3000 | xargs kill -9  # Frontend

nano .env```

# Change DB_PASSWORD=your_mysql_root_password

# Press Ctrl+X, then Y, then Enter to save**Reset database?**

```bash

# Seed MySQL database with triggers, procedures, functionscd backend

npm run seed:mysqlrm database/hostel.db

npm run seed:demo

# Start backend server```

npm run dev

```## Daily Use



**✅ Backend running on http://localhost:5000****Start Backend:**

```bash

### 3. Frontend Setup (Open NEW Terminal)cd backend

```bashnpm run dev

cd boys-hostel-management/frontend```

npm install

npm start**Start Frontend (new terminal):**

``````bash

cd frontend

**✅ Frontend running on http://localhost:3000**npm start

```

## 🔑 Login

- **URL**: http://localhost:3000**Stop servers:** Press `Ctrl+C` in each terminal

- **Email**: admin@hostel.com

- **Password**: admin123---



## 📊 Database Features Included📖 **Full guide**: See `SETUP_MAC.md`

- ✅ 4 Triggers (auto room occupancy updates)🔧 **Having issues?** Check `GITHUB_SETUP.md`

- ✅ 2 Stored Procedures (Add_New_Student, Mark_Bulk_Attendance)
- ✅ 3 Functions (Get_Room_Status, Total_Pending_Bills, Get_Attendance_Percentage)
- ✅ 20 Sample students with data
- ✅ 120 Mess bills (6 months)

## 🔧 Troubleshooting

### Port Already in Use?
```bash
# Kill backend process
lsof -ti:5000 | xargs kill -9

# Kill frontend process
lsof -ti:3000 | xargs kill -9
```

### MySQL Connection Error?
```bash
# Check if MySQL is running
brew services list | grep mysql

# Restart MySQL
brew services restart mysql

# Test connection
mysql -u root -p
# Enter your password
# Type: SHOW DATABASES;
# Type: exit
```

### Can't Connect to MySQL?
```bash
# Edit .env file again
cd backend
nano .env

# Verify these settings:
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_actual_password
# DB_NAME=BoysHostelManagement
```

### Re-seed Database?
```bash
cd backend
npm run seed:mysql
```

## 🚀 Daily Use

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

## Stop MySQL Service (Optional)
```bash
brew services stop mysql
```

---

📖 **Full MySQL Setup**: See [MYSQL_SETUP.md](MYSQL_SETUP.md)
📖 **Database Features**: See [DATABASE_FEATURES.md](DATABASE_FEATURES.md)
🔧 **GitHub Setup**: See [GITHUB_SETUP.md](GITHUB_SETUP.md)

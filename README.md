# Boys Hostel Management System 🏢

A full-stack hostel management system built with React, Express.js, and **MySQL**. Features student management, room allocation, attendance tracking, mess billing, **with database triggers, stored procedures, and user-defined functions**.

## ✨ Features
- 🔐 **Authentication**: JWT-based admin login
- 👥 **Student Management**: Add, view, update student records with local guardian info
- 🏠 **Room Management**: Create rooms, allocate/deallocate students, track occupancy (with triggers)
- 📝 **Attendance Tracking**: Mark daily attendance, bulk operations via stored procedures
- 🍽️ **Mess Management**: Assign students to mess halls, manage monthly bills
- 📊 **Dashboard**: Real-time statistics and overview
- ⚡ **Database Features**: 4 Triggers, 2 Stored Procedures, 3 User-Defined Functions

## 🛠️ Tech Stack
- **Frontend**: React 18, React Router 6, Axios, React Toastify
- **Backend**: Node.js, Express.js, MySQL2, JWT, bcryptjs
- **Database**: MySQL 8.0+ (with triggers/procedures/functions)

## 🎓 For Academic Projects
This project includes **all database features** required for college projects:
- ✅ **4 Triggers**: Auto-update room occupancy, absence alerts
- ✅ **2 Stored Procedures**: Add_New_Student, Mark_Bulk_Attendance
- ✅ **3 Functions**: Get_Room_Status, Total_Pending_Bills, Get_Attendance_Percentage
- ✅ **Normalized Schema**: 3NF with foreign keys and constraints

📖 **See [MYSQL_SETUP.md](MYSQL_SETUP.md) for complete MySQL setup**
📖 **See [DATABASE_FEATURES.md](DATABASE_FEATURES.md) for all database features**

## 📋 Prerequisites
- **Node.js** 18+ ([Download](https://nodejs.org/))
- **MySQL** 8.0+ ([Download](https://dev.mysql.com/downloads/mysql/))
- **npm** (comes with Node.js)
- **Git** ([Download](https://git-scm.com/))

## 🚀 Quick Start

### **📱 For Mac M2 Users - See [QUICKSTART_MAC.md](QUICKSTART_MAC.md)**

### For Windows/Linux Users

1. **Clone the repository**
```bash
git clone https://github.com/Sourabh-coder369/boys-hostel-management.git
cd boys-hostel-management
```

2. **Install & Start MySQL**
   - Install MySQL 8.0+
   - Start MySQL service
   - Note your root password

3. **Setup Backend**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and add your MySQL password
npm run seed:mysql
npm run dev
```
Backend will run on http://localhost:5000

3. **Setup Frontend** (open new terminal)
```bash
cd frontend
npm install
npm start
```
Frontend will run on http://localhost:3000

### For Windows Users (PowerShell)

1. **Backend Setup**
```powershell
cd backend
npm install
copy .env.example .env
npm run seed:demo
npm run dev
```

2. **Frontend Setup** (new PowerShell window)
```powershell
cd frontend
npm install
npm start
```

### 🔑 Default Login Credentials
- **Email**: `admin@hostel.com`
- **Password**: `admin123`

## 🧭 Project structure
```
backend/
    database/
        schema.js      # Schema + connection
        seed.js        # Seed on server start (basic)
        seedData.js    # Rich demo seed (20 students, rooms, mess, attendance, bills)
        hostel.db      # SQLite database (generated)
    middleware/auth.js
    routes/
        auth.js, students.js, rooms.js, attendance.js, mess.js, dashboard.js
    server.js        # Express server (uses seed.js on boot)

frontend/
    src/
        pages/Students, Rooms, Attendance, Mess, Dashboard, Auth
        utils/api.js   # Axios instance with token injection and proxy to 5000
```

## 🔌 Key API shapes (simplified)
- GET /api/students → { success, data: { students, total, page, limit, totalPages } }
- GET /api/rooms → { success, data: { rooms, total, ... } }
- GET /api/attendance → { success, data: { records, total, page, ... } }
- GET /api/attendance/today → { success, data: { date, students: [...] } }
- POST /api/attendance → { success, message }
- POST /api/attendance/bulk → { success, message, data: { successful, errors } }
- GET /api/mess → { success, data: [...] }
- GET /api/mess/assignments → { success, data: [...] }
- GET /api/mess/bills → { success, data: { bills, total, ... } }
- **POST /api/mess/assign → { success, message } — Assign student to mess**
- **DELETE /api/mess/assign/:srn → { success, message } — Remove student from mess**

## 🧪 Demo data
Run `npm run seed:demo` in `backend/` to populate:
- 20 students (SRN series), rooms R101–R110, guardians
- Room allocations and mess assignments
- Attendance for the last few days
- Mess bills sample data

To reset: delete `backend\database\hostel.db`; then run seed again.

## � Demo Data
Running `npm run seed:demo` will populate:
- 21 students with SRN series (PES2UG22CS001-021)
- 10 rooms (R101-R110) with varying capacities
- 2 mess halls (North Wing, South Wing)
- Local guardian information
- Room allocations
- Attendance records for recent days
- Sample mess bills

## 🗂️ Project Structure
```
backend/
├── database/
│   ├── schema.js       # Database schema
│   ├── seed.js         # Basic seeding
│   ├── seedData.js     # Demo data seeding
│   └── hostel.db       # SQLite database (auto-generated)
├── middleware/
│   └── auth.js         # JWT authentication
├── routes/             # API endpoints
│   ├── auth.js
│   ├── students.js
│   ├── rooms.js
│   ├── attendance.js
│   ├── mess.js
│   └── dashboard.js
├── server.js           # Express server
└── package.json

frontend/
├── src/
│   ├── components/     # Reusable components
│   ├── context/        # Auth context
│   ├── pages/          # Page components
│   │   ├── Auth/
│   │   ├── Students/
│   │   ├── Rooms/
│   │   ├── Attendance/
│   │   ├── Mess/
│   │   └── Dashboard.js
│   ├── utils/
│   │   └── api.js      # Axios config
│   ├── App.js
│   └── index.js
└── package.json
```

## 🎯 Key Features Guide

### Mess Assignment
1. Navigate to **Students** → Click on any student
2. Scroll to **"Mess Assignment"** section
3. Click **"Assign Mess"** (or "Change Mess" if already assigned)
4. Select a mess hall from dropdown
5. Click **"Assign Mess"** to confirm
6. To remove: Click **"Remove from Mess"** button

### Room Allocation
1. Navigate to **Rooms** → Click on a room
2. View current occupancy and allocated students
3. Click **"Allocate Student"** button
4. Select an unallocated student from dropdown
5. Click **"Allocate Room"** to confirm
6. To remove: Click deallocate button next to student

### Attendance Marking
1. Navigate to **Attendance** → **Today's Attendance**
2. Use date picker to select any date
3. Mark individual: Click **Present/Absent** button for each student
4. Bulk operations: Click **"Mark All Present"** button
5. View real-time statistics at the top

## �🛠️ Troubleshooting

### Port Already in Use
**Mac/Linux:**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

**Windows:**
```powershell
# Kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F
# Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Frontend Can't Connect to Backend
- Ensure backend is running on http://localhost:5000
- Check `frontend/package.json` has `"proxy": "http://localhost:5000"`
- Clear browser cache and restart frontend

### Reset Database
```bash
# Delete the database file
rm backend/database/hostel.db  # Mac/Linux
del backend\database\hostel.db  # Windows

# Re-run seeding
cd backend
npm run seed:demo
```

### Node Version Issues (Mac M2)
If you encounter issues on Mac M2:
```bash
# Check Node version (should be 18+)
node --version

# If needed, install/update Node.js
brew install node@18
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - Admin login
- `POST /api/auth/register` - Register admin (disabled in production)

### Students
- `GET /api/students` - List students (with pagination)
- `GET /api/students/:srn` - Get student details
- `POST /api/students` - Create new student
- `PUT /api/students/:srn` - Update student

### Rooms
- `GET /api/rooms` - List rooms
- `GET /api/rooms/:room_no` - Get room details
- `POST /api/rooms` - Create new room
- `POST /api/rooms/:room_no/allocate` - Allocate student to room
- `DELETE /api/rooms/:room_no/allocate/:srn` - Deallocate student

### Attendance
- `GET /api/attendance` - Get attendance history
- `GET /api/attendance/today` - Get today's attendance
- `POST /api/attendance` - Mark single attendance
- `POST /api/attendance/bulk` - Bulk mark attendance

### Mess
- `GET /api/mess` - List mess halls
- `GET /api/mess/assignments` - Get student-mess assignments
- `GET /api/mess/bills` - List mess bills
- `POST /api/mess/assign` - Assign student to mess
- `DELETE /api/mess/assign/:srn` - Remove student from mess
- `PUT /api/mess/bills/:id` - Update bill status

### Dashboard
- `GET /api/dashboard` - Get dashboard statistics

## 🧪 Testing
All endpoints require JWT authentication (except login/register). Include the token in headers:
```
Authorization: Bearer <your-jwt-token>
```

## 🤝 Contributing
This is a demo project. Feel free to fork and modify for your needs.

## 📝 Notes
- SQLite database is used for simplicity (no separate DB installation needed)
- All passwords are hashed using bcrypt
- JWT tokens expire after 7 days
- File uploads (student photos, receipts) are stored in `backend/uploads/`

## 📄 License
For educational and demo purposes.

---

**Built with ❤️ for hostel management**

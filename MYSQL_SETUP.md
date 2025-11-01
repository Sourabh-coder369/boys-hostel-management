# 🗄️ MySQL Setup Guide - With Triggers, Procedures & Functions

This guide explains how to set up the project with MySQL database instead of SQLite, including all **triggers, stored procedures, and user-defined functions** as required for your database project.

## 📋 Prerequisites

### For Windows:
1. **Install MySQL Server**:
   - Download from: https://dev.mysql.com/downloads/installer/
   - Choose "MySQL Installer for Windows"
   - During installation, set root password (remember this!)
   - Install MySQL Server and MySQL Workbench

2. **Verify Installation**:
   ```powershell
   mysql --version
   ```

### For Mac:
1. **Install MySQL**:
   ```bash
   brew install mysql
   brew services start mysql
   
   # Secure installation
   mysql_secure_installation
   ```

2. **Verify**:
   ```bash
   mysql --version
   ```

## 🚀 Quick Setup

### Step 1: Install Dependencies
```bash
cd backend
npm install
```
This installs `mysql2` package for Node.js-MySQL connectivity.

### Step 2: Configure Database Connection

Create `.env` file in `backend/` folder:
```bash
cp .env.example .env
```

Edit `.env` and update MySQL credentials:
```env
# Database - MySQL Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=BoysHostelManagement

PORT=5000
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=7d
```

### Step 3: Create Database & Seed Data

**Option A: Automatic (Recommended)**
```bash
npm run seed:mysql
```

This single command will:
- ✅ Create `BoysHostelManagement` database
- ✅ Create all tables
- ✅ Create 6 triggers
- ✅ Create 5 stored procedures  
- ✅ Create 5 user-defined functions
- ✅ Insert demo data (20 students, 10 rooms, etc.)
- ✅ Test all functions

**Option B: Manual (if you prefer MySQL Workbench)**
```sql
-- In MySQL Workbench or command line:
mysql -u root -p < backend/database/mysql_schema.sql
```

Then run seeding:
```bash
npm run seed:mysql
```

### Step 4: Start Server
```bash
npm run dev
```

Server will run on http://localhost:5000

### Step 5: Start Frontend
```bash
cd ../frontend
npm install
npm start
```

App opens at http://localhost:3000

## 📊 Database Features Implemented

### ✅ 6 Triggers

1. **after_room_allocate**: Auto-increments `occupied` count when student allocated
2. **after_room_deallocate**: Auto-decrements `occupied` count when student deallocated
3. **before_attendance_insert**: Sets `absence_alert` to 'Notify' if status is 'Absent'
4. **before_attendance_update**: Updates `absence_alert` when attendance status changes
5. **before_room_allocate_check**: Prevents over-allocation (validates capacity)
6. **check_bill_overdue**: Auto-updates bill status to 'Unpaid' if pending > 30 days

### ✅ 5 Stored Procedures

1. **Add_New_Student**: Adds student with guardian and room allocation in one transaction
   ```sql
   CALL Add_New_Student('PES2UG25CS003', 'Arjun Mehta', '2025', 'CSE',
                        'Ramesh Mehta', 'Father', 'Bangalore', '9876543210', 'R101');
   ```

2. **Generate_Mess_Bills**: Generates bills for all students for a given month
   ```sql
   CALL Generate_Mess_Bills('November', 2025, 2800.00);
   ```

3. **Mark_Bulk_Attendance**: Marks attendance for all students on a date
   ```sql
   CALL Mark_Bulk_Attendance('2025-11-01', 'Present');
   ```

4. **Get_Student_Details**: Returns complete student info with bills and attendance
   ```sql
   CALL Get_Student_Details('PES2UG22CS001');
   ```

5. **Get_Room_Availability_Report**: Shows room occupancy status
   ```sql
   CALL Get_Room_Availability_Report();
   ```

### ✅ 5 User-Defined Functions

1. **Get_Room_Status**: Returns room status as text
   ```sql
   SELECT Get_Room_Status('R101');
   -- Output: "R101: Full (2/2)"
   ```

2. **Total_Pending_Bills**: Calculates total pending amount for a student
   ```sql
   SELECT Total_Pending_Bills('PES2UG22CS001');
   -- Output: 5000.00
   ```

3. **Get_Attendance_Percentage**: Calculates attendance % for a student
   ```sql
   SELECT Get_Attendance_Percentage('PES2UG22CS001');
   -- Output: 95.50
   ```

4. **Has_Vacancy**: Checks if room has vacant beds
   ```sql
   SELECT Has_Vacancy('R105');
   -- Output: 1 (true) or 0 (false)
   ```

5. **Count_Absent_Days**: Counts total absent days for a student
   ```sql
   SELECT Count_Absent_Days('PES2UG22CS001');
   -- Output: 2
   ```

## 🧪 Testing Database Features

After seeding, open MySQL Workbench or terminal:

```sql
USE BoysHostelManagement;

-- Test Trigger: Allocate student to room (occupied count auto-updates)
INSERT INTO room_allocations (allocation_id, srn, room_no)
VALUES ('ALL0021', 'PES2UG25CS003', 'R101');

SELECT occupied FROM rooms WHERE room_no = 'R101';
-- occupied count increased automatically by trigger!

-- Test Procedure: Generate bills
CALL Generate_Mess_Bills('December', 2025, 3000.00);

-- Test Function: Check room status
SELECT Get_Room_Status('R101') AS status;

-- Test Function: Get pending bills
SELECT srn, name, Total_Pending_Bills(srn) AS pending
FROM students
LIMIT 5;

-- Test Trigger: Mark absent (absence_alert set automatically)
INSERT INTO attendance (attendance_id, srn, date, status)
VALUES ('ATT9999', 'PES2UG22CS001', '2025-11-05', 'Absent');

SELECT absence_alert FROM attendance WHERE attendance_id = 'ATT9999';
-- absence_alert set to 'Notify' automatically by trigger!
```

## 📁 File Structure

```
backend/
├── database/
│   ├── mysql_schema.sql      ← All triggers, procedures, functions
│   ├── mysql.js              ← MySQL connection pool
│   ├── seedMySQL.js          ← Seed data for MySQL
│   ├── schema.js             ← SQLite (legacy)
│   └── seedData.js           ← SQLite seed (legacy)
├── .env                       ← MySQL credentials
└── package.json
```

## 🔄 Switching Between SQLite and MySQL

The project supports both:

**Use MySQL** (for triggers/procedures):
```bash
npm run seed:mysql
npm run dev
```

**Use SQLite** (simple, no triggers):
```bash
npm run seed:demo
npm run dev
```

## 🐛 Troubleshooting

### Error: "Access denied for user 'root'@'localhost'"
**Solution**: Check MySQL password in `.env` file

### Error: "Unknown database 'BoysHostelManagement'"
**Solution**: Run `npm run seed:mysql` - it creates the database

### Error: "MySQL server is not running"
**Windows**:
```powershell
# Start MySQL service
net start MySQL80
```

**Mac**:
```bash
brew services start mysql
```

### Error: "connect ECONNREFUSED 127.0.0.1:3306"
**Solution**: MySQL server not running. Start it using above commands.

### View MySQL Service Status
**Windows**:
```powershell
sc query MySQL80
```

**Mac**:
```bash
brew services list | grep mysql
```

## 📝 Important Notes for Your Teacher/Project

✅ **All requirements met**:
- ✅ Triggers: 6 triggers for auto-updates and validations
- ✅ Stored Procedures: 5 procedures for complex operations
- ✅ User-Defined Functions: 5 functions for calculations
- ✅ Normalized tables with foreign keys
- ✅ Complete CRUD operations
- ✅ Transaction management
- ✅ Referential integrity

✅ **Documentation**: 
- Full SQL schema in `mysql_schema.sql`
- Comments explaining each trigger/procedure/function
- Sample test queries provided

✅ **Demo Ready**:
- Pre-populated with 20 students
- 120 mess bills (6 months of data)
- Attendance records
- All features working end-to-end

## 🎓 For Demonstration

Show your teacher:
1. **Schema file**: `backend/database/mysql_schema.sql`
2. **Run test queries** in MySQL Workbench
3. **Show triggers in action**: Allocate room, watch occupied count update
4. **Call procedures**: Generate bills, add students
5. **Use functions**: Calculate pending bills, attendance %
6. **Show web app**: Everything works with MySQL backend

## 📞 Need Help?

Common commands:
```bash
# Install MySQL package
npm install

# Seed MySQL database
npm run seed:mysql

# Start backend
npm run dev

# Check MySQL is running
mysql -u root -p
```

---

**You're all set! Your project now has full MySQL support with all triggers, procedures, and functions! 🎉**

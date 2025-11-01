const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'hostel.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    // Users table (simplified - admin only)
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(100) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'Admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Students table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        srn VARCHAR(15) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        batch VARCHAR(10) NOT NULL,
        course VARCHAR(50) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Rooms table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_no VARCHAR(10) UNIQUE NOT NULL,
        capacity INTEGER DEFAULT 2,
        occupied INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Local Guardian table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS local_guardians (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lg_id VARCHAR(10) UNIQUE NOT NULL,
        g_name VARCHAR(200) NOT NULL,
        relation VARCHAR(50),
        address TEXT,
        contact_info VARCHAR(20),
        srn VARCHAR(15) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE
      )
    `);

    // Room Allocation table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS room_allocations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        allocation_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL,
        room_no VARCHAR(10) NOT NULL,
        allocation_date DATE DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (room_no) REFERENCES rooms(room_no) ON DELETE CASCADE,
        UNIQUE(srn)
      )
    `);

    // Mess table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS mess (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mess_id VARCHAR(10) UNIQUE NOT NULL,
        mess_name VARCHAR(100) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Student Mess assignment table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS student_mess (
        srn VARCHAR(15) PRIMARY KEY,
        mess_id VARCHAR(10) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (mess_id) REFERENCES mess(mess_id) ON DELETE CASCADE
      )
    `);

    // Attendance table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        attendance_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL,
        date DATE NOT NULL,
        status VARCHAR(20) CHECK(status IN ('Present', 'Absent', 'Leave')) DEFAULT 'Present',
        absence_alert VARCHAR(10),
        room_no VARCHAR(10),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (room_no) REFERENCES rooms(room_no),
        UNIQUE(srn, date)
      )
    `);

    // Mess bills table (matching SQL file)
    db.run(`
      CREATE TABLE IF NOT EXISTS mess_bills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bill_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL,
        month VARCHAR(20) NOT NULL,
        year INTEGER NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) CHECK(status IN ('Paid', 'Unpaid', 'Pending')) DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        UNIQUE(srn, month, year)
      )
    `);

    console.log('Database schema initialized successfully');
  });
}

module.exports = db;

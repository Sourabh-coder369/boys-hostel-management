const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedMySQLData() {
  try {
    console.log('Starting MySQL data seeding...\n');

    // Connect to MySQL
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });

    console.log('✓ Connected to MySQL server');

    // Create database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'BoysHostelManagement'}`);
    console.log(`✓ Database '${process.env.DB_NAME || 'BoysHostelManagement'}' created/verified`);
    
    await connection.query(`USE ${process.env.DB_NAME || 'BoysHostelManagement'}`);
    
    console.log('Creating tables...');
    
    // Create all tables first
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        srn VARCHAR(15) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        batch VARCHAR(10) NOT NULL,
        course VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_no VARCHAR(10) UNIQUE NOT NULL,
        capacity INT DEFAULT 2,
        occupied INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CHECK (occupied <= capacity)
      )`,
      `CREATE TABLE IF NOT EXISTS local_guardians (
        id INT AUTO_INCREMENT PRIMARY KEY,
        lg_id VARCHAR(10) UNIQUE NOT NULL,
        g_name VARCHAR(200) NOT NULL,
        relation VARCHAR(50),
        address TEXT,
        contact_info VARCHAR(20),
        srn VARCHAR(15) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS room_allocations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        allocation_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL UNIQUE,
        room_no VARCHAR(10) NOT NULL,
        allocation_date DATE DEFAULT (CURRENT_DATE),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (room_no) REFERENCES rooms(room_no) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS mess (
        id INT AUTO_INCREMENT PRIMARY KEY,
        mess_id VARCHAR(10) UNIQUE NOT NULL,
        mess_name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS student_mess (
        srn VARCHAR(15) PRIMARY KEY,
        mess_id VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (mess_id) REFERENCES mess(mess_id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        attendance_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL,
        date DATE NOT NULL,
        status VARCHAR(20) CHECK(status IN ('Present', 'Absent', 'Leave')) DEFAULT 'Present',
        absence_alert VARCHAR(10),
        room_no VARCHAR(10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        FOREIGN KEY (room_no) REFERENCES rooms(room_no),
        UNIQUE(srn, date)
      )`,
      `CREATE TABLE IF NOT EXISTS mess_bills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bill_id VARCHAR(10) UNIQUE NOT NULL,
        srn VARCHAR(15) NOT NULL,
        month VARCHAR(20) NOT NULL,
        year INT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) CHECK(status IN ('Paid', 'Unpaid', 'Pending')) DEFAULT 'Pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
        UNIQUE(srn, month, year)
      )`
    ];

    for (const table of tables) {
      await connection.query(table);
    }
    console.log('✓ Tables created');

    console.log('Creating triggers...');
    
    // Drop triggers if they exist and recreate
    const triggers = [
      `DROP TRIGGER IF EXISTS after_room_allocate`,
      `CREATE TRIGGER after_room_allocate
       AFTER INSERT ON room_allocations
       FOR EACH ROW
       UPDATE rooms SET occupied = occupied + 1 WHERE room_no = NEW.room_no`,
      
      `DROP TRIGGER IF EXISTS after_room_deallocate`,
      `CREATE TRIGGER after_room_deallocate
       AFTER DELETE ON room_allocations
       FOR EACH ROW
       UPDATE rooms SET occupied = occupied - 1 WHERE room_no = OLD.room_no`,
      
      `DROP TRIGGER IF EXISTS before_attendance_insert`,
      `CREATE TRIGGER before_attendance_insert
       BEFORE INSERT ON attendance
       FOR EACH ROW
       SET NEW.absence_alert = IF(NEW.status = 'Absent', 'Notify', 'None')`,
      
      `DROP TRIGGER IF EXISTS before_attendance_update`,
      `CREATE TRIGGER before_attendance_update
       BEFORE UPDATE ON attendance
       FOR EACH ROW
       SET NEW.absence_alert = IF(NEW.status = 'Absent', 'Notify', 'None')`
    ];

    for (const trigger of triggers) {
      await connection.query(trigger);
    }
    console.log('✓ Triggers created (4 triggers)');

    console.log('Creating stored procedures...');
    
    // Drop and create procedures
    await connection.query(`DROP PROCEDURE IF EXISTS Add_New_Student`);
    await connection.query(`
      CREATE PROCEDURE Add_New_Student(
        IN p_srn VARCHAR(15),
        IN p_name VARCHAR(100),
        IN p_batch VARCHAR(10),
        IN p_course VARCHAR(50),
        IN p_g_name VARCHAR(200),
        IN p_relation VARCHAR(50),
        IN p_address TEXT,
        IN p_contact VARCHAR(20),
        IN p_room_no VARCHAR(10)
      )
      BEGIN
        DECLARE lg_id_val VARCHAR(10);
        DECLARE alloc_id_val VARCHAR(10);
        DECLARE max_lg_id INT;
        DECLARE max_alloc_id INT;
        
        START TRANSACTION;
        INSERT INTO students (srn, name, batch, course) VALUES (p_srn, p_name, p_batch, p_course);
        SELECT COALESCE(MAX(CAST(SUBSTRING(lg_id, 3) AS UNSIGNED)), 0) INTO max_lg_id FROM local_guardians;
        SET lg_id_val = CONCAT('LG', LPAD(max_lg_id + 1, 4, '0'));
        INSERT INTO local_guardians (lg_id, g_name, relation, address, contact_info, srn)
        VALUES (lg_id_val, p_g_name, p_relation, p_address, p_contact, p_srn);
        SELECT COALESCE(MAX(CAST(SUBSTRING(allocation_id, 4) AS UNSIGNED)), 0) INTO max_alloc_id FROM room_allocations;
        SET alloc_id_val = CONCAT('ALL', LPAD(max_alloc_id + 1, 4, '0'));
        INSERT INTO room_allocations (allocation_id, srn, room_no) VALUES (alloc_id_val, p_srn, p_room_no);
        COMMIT;
        SELECT 'Student added successfully' AS message;
      END
    `);

    await connection.query(`DROP PROCEDURE IF EXISTS Mark_Bulk_Attendance`);
    await connection.query(`
      CREATE PROCEDURE Mark_Bulk_Attendance(
        IN p_date DATE,
        IN p_status VARCHAR(20)
      )
      BEGIN
        INSERT INTO attendance (attendance_id, srn, date, status, room_no)
        SELECT 
          CONCAT('ATT', LPAD((SELECT COALESCE(MAX(CAST(SUBSTRING(attendance_id, 4) AS UNSIGNED)), 0) FROM attendance) + ROW_NUMBER() OVER (), 4, '0')),
          s.srn,
          p_date,
          p_status,
          ra.room_no
        FROM students s
        LEFT JOIN room_allocations ra ON s.srn = ra.srn
        WHERE s.srn NOT IN (SELECT srn FROM attendance WHERE date = p_date);
      END
    `);

    console.log('✓ Stored procedures created (2 procedures)');

    console.log('Creating user-defined functions...');
    
    // Drop and create functions
    await connection.query(`DROP FUNCTION IF EXISTS Get_Room_Status`);
    await connection.query(`
      CREATE FUNCTION Get_Room_Status(p_room_no VARCHAR(10))
      RETURNS VARCHAR(100)
      DETERMINISTIC
      BEGIN
        DECLARE v_capacity INT;
        DECLARE v_occupied INT;
        DECLARE status_msg VARCHAR(100);
        
        SELECT capacity, occupied INTO v_capacity, v_occupied FROM rooms WHERE room_no = p_room_no;
        
        IF v_occupied IS NULL THEN
          RETURN 'Room not found';
        END IF;
        
        IF v_occupied = 0 THEN
          SET status_msg = CONCAT(p_room_no, ': Empty (0/', v_capacity, ')');
        ELSEIF v_occupied < v_capacity THEN
          SET status_msg = CONCAT(p_room_no, ': Partially Filled (', v_occupied, '/', v_capacity, ')');
        ELSE
          SET status_msg = CONCAT(p_room_no, ': Full (', v_occupied, '/', v_capacity, ')');
        END IF;
        
        RETURN status_msg;
      END
    `);

    await connection.query(`DROP FUNCTION IF EXISTS Total_Pending_Bills`);
    await connection.query(`
      CREATE FUNCTION Total_Pending_Bills(p_srn VARCHAR(15))
      RETURNS DECIMAL(10,2)
      DETERMINISTIC
      BEGIN
        DECLARE total DECIMAL(10,2);
        SELECT COALESCE(SUM(amount), 0.00) INTO total
        FROM mess_bills WHERE srn = p_srn AND status IN ('Pending', 'Unpaid');
        RETURN total;
      END
    `);

    await connection.query(`DROP FUNCTION IF EXISTS Get_Attendance_Percentage`);
    await connection.query(`
      CREATE FUNCTION Get_Attendance_Percentage(p_srn VARCHAR(15))
      RETURNS DECIMAL(5,2)
      DETERMINISTIC
      BEGIN
        DECLARE total_days INT;
        DECLARE present_days INT;
        DECLARE percentage DECIMAL(5,2);
        
        SELECT COUNT(*) INTO total_days FROM attendance WHERE srn = p_srn;
        
        IF total_days = 0 THEN
          RETURN 0.00;
        END IF;
        
        SELECT COUNT(*) INTO present_days FROM attendance WHERE srn = p_srn AND status = 'Present';
        SET percentage = (present_days / total_days) * 100;
        
        RETURN percentage;
      END
    `);

    console.log('✓ User-defined functions created (3 functions)');
    console.log('✓ Database schema initialized successfully!');
    console.log('\n📊 Summary: 4 Triggers, 2 Procedures, 3 Functions');

    // Hash password for admin
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Insert data
    await connection.query(`INSERT IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`,
      ['admin', 'admin@hostel.com', hashedPassword, 'Admin']);
    console.log('\n✓ Admin user created');

    // Insert Rooms
    const rooms = [
      'R101', 'R102', 'R103', 'R104', 'R105',
      'R106', 'R107', 'R108', 'R109', 'R110'
    ];

    for (const room_no of rooms) {
      await connection.query(`INSERT IGNORE INTO rooms (room_no, capacity, occupied) VALUES (?, 2, 0)`, [room_no]);
    }
    console.log('✓ Rooms created (R101-R110)');

    // Insert Mess Halls
    await connection.query(`INSERT IGNORE INTO mess (mess_id, mess_name) VALUES ('M1', 'Food Court')`);
    await connection.query(`INSERT IGNORE INTO mess (mess_id, mess_name) VALUES ('M2', 'SKM Mess')`);
    console.log('✓ Mess halls created');

    // Insert Students
    const students = [
      ['PES2UG22CS001', 'Aarav Kumar', '2022', 'CSE'],
      ['PES2UG22CS002', 'Vivaan Sharma', '2022', 'CSE'],
      ['PES2UG22CS003', 'Reyansh Verma', '2022', 'CSE'],
      ['PES2UG22CS004', 'Aadhya Singh', '2022', 'CSE'],
      ['PES2UG22EC001', 'Aditya Patel', '2022', 'ECE'],
      ['PES2UG22EC002', 'Arjun Reddy', '2022', 'ECE'],
      ['PES2UG22EC003', 'Diya Nair', '2022', 'ECE'],
      ['PES2UG23IT001', 'Rohan Mehta', '2023', 'IT'],
      ['PES2UG23IT002', 'Karan Singh', '2023', 'IT'],
      ['PES2UG23IT003', 'Ananya Desai', '2023', 'IT'],
      ['PES2UG23IT004', 'Ishita Kapoor', '2023', 'IT'],
      ['PES2UG23ME001', 'Siddharth Rao', '2023', 'Mechanical'],
      ['PES2UG23ME002', 'Ishaan Verma', '2023', 'Mechanical'],
      ['PES2UG23ME003', 'Vihaan Jain', '2023', 'Mechanical'],
      ['PES2UG24CV001', 'Ayush Gupta', '2024', 'Civil'],
      ['PES2UG24CV002', 'Kabir Joshi', '2024', 'Civil'],
      ['PES2UG24EE001', 'Aryan Malhotra', '2024', 'EEE'],
      ['PES2UG24EE002', 'Saanvi Iyer', '2024', 'EEE'],
      ['PES2UG25CS001', 'Advait Saxena', '2025', 'CSE'],
      ['PES2UG25CS002', 'Navya Krishnan', '2025', 'CSE']
    ];

    for (const student of students) {
      await connection.query(`INSERT IGNORE INTO students (srn, name, batch, course) VALUES (?, ?, ?, ?)`, student);
    }
    console.log('✓ 20 students created');

    // Insert Local Guardians
    const guardians = [
      'Rajesh Kumar', 'Amit Sharma', 'Vikram Verma', 'Manoj Singh', 'Ramesh Patel',
      'Suresh Reddy', 'Anil Nair', 'Vijay Mehta', 'Sandeep Singh', 'Rahul Desai',
      'Deepak Kapoor', 'Mohan Rao', 'Prakash Verma', 'Ravi Jain', 'Sanjay Gupta',
      'Ashok Joshi', 'Naveen Malhotra', 'Pradeep Iyer', 'Dinesh Saxena', 'Ajay Krishnan'
    ];

    for (let i = 0; i < students.length; i++) {
      const lgId = 'LG' + String(i + 1).padStart(4, '0');
      await connection.query(
        `INSERT IGNORE INTO local_guardians (lg_id, g_name, relation, address, contact_info, srn) VALUES (?, ?, ?, ?, ?, ?)`,
        [lgId, guardians[i], 'Father', `Address ${i + 1}, Bangalore`, `98765${String(i).padStart(5, '0')}`, students[i][0]]
      );
    }
    console.log('✓ Local guardians created');

    // Room Allocations (triggers will update occupied count)
    for (let i = 0; i < 20; i++) {
      const roomNo = rooms[Math.floor(i / 2)];
      const allocationId = 'ALL' + String(i + 1).padStart(4, '0');
      await connection.query(
        `INSERT IGNORE INTO room_allocations (allocation_id, srn, room_no) VALUES (?, ?, ?)`,
        [allocationId, students[i][0], roomNo]
      );
    }
    console.log('✓ Room allocations created (triggers updated occupied count automatically)');

    // Mess Assignments
    for (let i = 0; i < students.length; i++) {
      const messId = i % 2 === 0 ? 'M1' : 'M2';
      await connection.query(`INSERT IGNORE INTO student_mess (srn, mess_id) VALUES (?, ?)`, [students[i][0], messId]);
    }
    console.log('✓ Mess assignments created');

    // Generate Mess Bills for last 6 months
    const monthNames = ['June', 'July', 'August', 'September', 'October', 'November'];
    const currentYear = new Date().getFullYear();
    let billCounter = 1;
    
    for (const month of monthNames) {
      for (const student of students) {
        const billId = 'BILL' + String(billCounter).padStart(4, '0');
        const amount = (2500 + Math.random() * 500).toFixed(2);
        await connection.query(
          `INSERT IGNORE INTO mess_bills (bill_id, srn, month, year, amount, status) VALUES (?, ?, ?, ?, ?, ?)`,
          [billId, student[0], month, currentYear, amount, 'Pending']
        );
        billCounter++;
      }
    }
    console.log('✓ Mess bills created for last 6 months (120 bills)');

    // Mark Bulk Attendance using stored procedure
    for (let i = 0; i < 3; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      await connection.query(`CALL Mark_Bulk_Attendance(?, ?)`, [dateStr, 'Present']);
    }
    console.log('✓ Attendance marked for last 3 days using stored procedure');

    // Test Functions
    console.log('\n=== Testing Database Features ===');
    
    const [roomStatus] = await connection.query(`SELECT Get_Room_Status('R101') AS status`);
    console.log('✓ Function Get_Room_Status:', roomStatus[0].status);
    
    const [pendingBills] = await connection.query(`SELECT Total_Pending_Bills('PES2UG22CS001') AS total`);
    console.log('✓ Function Total_Pending_Bills: ₹' + pendingBills[0].total);
    
    const [attendance] = await connection.query(`SELECT Get_Attendance_Percentage('PES2UG22CS001') AS percentage`);
    console.log('✓ Function Get_Attendance_Percentage:', attendance[0].percentage + '%');

    await connection.end();

    console.log('\n✅ MySQL Database Setup Complete!');
    console.log('\n📊 Database Summary:');
    console.log('   - 4 Triggers (room occupancy auto-update, absence alerts)');
    console.log('   - 2 Stored Procedures (Add_New_Student, Mark_Bulk_Attendance)');
    console.log('   - 3 User-Defined Functions (room status, pending bills, attendance %)');
    console.log('   - 20 Students with guardians and room allocations');
    console.log('   - 10 Rooms (R101-R110)');
    console.log('   - 2 Mess halls');
    console.log('   - 120 Mess bills (6 months)');
    console.log('   - Attendance for last 3 days');
    
    console.log('\n🔑 Login Credentials:');
    console.log('   Email: admin@hostel.com');
    console.log('   Password: admin123');
    
    console.log('\n📖 Next Steps:');
    console.log('   1. Start backend: npm run dev');
    console.log('   2. Start frontend: cd ../frontend && npm start');
    console.log('   3. Login at http://localhost:3000');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error seeding database:', error.message);
    console.error('\nPlease ensure:');
    console.error('1. MySQL server is running');
    console.error('2. Password in .env is correct');
    console.error('3. User has CREATE DATABASE permission');
    process.exit(1);
  }
}

seedMySQLData();

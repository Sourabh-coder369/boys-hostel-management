const bcrypt = require('bcryptjs');
const db = require('./schema');

async function seedData() {
  try {
    console.log('Starting to seed data...');

    // Hash password for admin
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // 1. Insert Admin User
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT OR IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`,
        ['admin', 'admin@hostel.com', hashedPassword, 'Admin'],
        (err) => {
          if (err) reject(err);
          else {
            console.log('✓ Admin user created');
            resolve();
          }
        }
      );
    });

    // 2. Insert Rooms (R101 to R110 - all 2-seater)
    const rooms = [
      { room_no: 'R101', capacity: 2, occupied: 2 },
      { room_no: 'R102', capacity: 2, occupied: 2 },
      { room_no: 'R103', capacity: 2, occupied: 2 },
      { room_no: 'R104', capacity: 2, occupied: 2 },
      { room_no: 'R105', capacity: 2, occupied: 2 },
      { room_no: 'R106', capacity: 2, occupied: 2 },
      { room_no: 'R107', capacity: 2, occupied: 2 },
      { room_no: 'R108', capacity: 2, occupied: 2 },
      { room_no: 'R109', capacity: 2, occupied: 2 },
      { room_no: 'R110', capacity: 2, occupied: 2 }
    ];

    for (const room of rooms) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO rooms (room_no, capacity, occupied) VALUES (?, ?, ?)`,
          [room.room_no, room.capacity, room.occupied],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Rooms created (R101-R110)');

    // 3. Insert Mess Halls
    const messHalls = [
      { mess_id: 'M1', mess_name: 'Food Court' },
      { mess_id: 'M2', mess_name: 'SKM Mess' }
    ];

    for (const mess of messHalls) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO mess (mess_id, mess_name) VALUES (?, ?)`,
          [mess.mess_id, mess.mess_name],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Mess halls created (Food Court, SKM Mess)');

    // 4. Insert Students (20 students)
    const students = [
      { srn: 'PES2UG22CS001', name: 'Aarav Kumar', batch: '2022', course: 'CSE' },
      { srn: 'PES2UG22CS002', name: 'Vivaan Sharma', batch: '2022', course: 'CSE' },
      { srn: 'PES2UG22CS003', name: 'Reyansh Verma', batch: '2022', course: 'CSE' },
      { srn: 'PES2UG22CS004', name: 'Aadhya Singh', batch: '2022', course: 'CSE' },
      { srn: 'PES2UG22EC001', name: 'Aditya Patel', batch: '2022', course: 'ECE' },
      { srn: 'PES2UG22EC002', name: 'Arjun Reddy', batch: '2022', course: 'ECE' },
      { srn: 'PES2UG22EC003', name: 'Diya Nair', batch: '2022', course: 'ECE' },
      { srn: 'PES2UG23IT001', name: 'Rohan Mehta', batch: '2023', course: 'IT' },
      { srn: 'PES2UG23IT002', name: 'Karan Singh', batch: '2023', course: 'IT' },
      { srn: 'PES2UG23IT003', name: 'Ananya Desai', batch: '2023', course: 'IT' },
      { srn: 'PES2UG23IT004', name: 'Ishita Kapoor', batch: '2023', course: 'IT' },
      { srn: 'PES2UG23ME001', name: 'Siddharth Rao', batch: '2023', course: 'Mechanical' },
      { srn: 'PES2UG23ME002', name: 'Ishaan Verma', batch: '2023', course: 'Mechanical' },
      { srn: 'PES2UG23ME003', name: 'Vihaan Jain', batch: '2023', course: 'Mechanical' },
      { srn: 'PES2UG24CV001', name: 'Ayush Gupta', batch: '2024', course: 'Civil' },
      { srn: 'PES2UG24CV002', name: 'Kabir Joshi', batch: '2024', course: 'Civil' },
      { srn: 'PES2UG24EE001', name: 'Aryan Malhotra', batch: '2024', course: 'EEE' },
      { srn: 'PES2UG24EE002', name: 'Saanvi Iyer', batch: '2024', course: 'EEE' },
      { srn: 'PES2UG25CS001', name: 'Advait Saxena', batch: '2025', course: 'CSE' },
      { srn: 'PES2UG25CS002', name: 'Navya Krishnan', batch: '2025', course: 'CSE' }
    ];

    for (const student of students) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO students (srn, name, batch, course) VALUES (?, ?, ?, ?)`,
          [student.srn, student.name, student.batch, student.course],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ 20 students created');

    // 5. Insert Local Guardians (20 guardians for 20 students)
    const guardians = [
      { lg_id: 'LG001', g_name: 'Rajesh Kumar', relation: 'Uncle', address: 'MG Road, Bangalore', contact_info: '9876543210', srn: 'PES2UG22CS001' },
      { lg_id: 'LG002', g_name: 'Suresh Sharma', relation: 'Father', address: 'Indiranagar, Bangalore', contact_info: '9876543211', srn: 'PES2UG22CS002' },
      { lg_id: 'LG003', g_name: 'Amit Verma', relation: 'Uncle', address: 'Koramangala, Bangalore', contact_info: '9876543212', srn: 'PES2UG22CS003' },
      { lg_id: 'LG004', g_name: 'Pradeep Singh', relation: 'Father', address: 'JP Nagar, Bangalore', contact_info: '9876543213', srn: 'PES2UG22CS004' },
      { lg_id: 'LG005', g_name: 'Mahesh Patel', relation: 'Brother', address: 'Whitefield, Bangalore', contact_info: '9876543214', srn: 'PES2UG22EC001' },
      { lg_id: 'LG006', g_name: 'Ramesh Reddy', relation: 'Uncle', address: 'HSR Layout, Bangalore', contact_info: '9876543215', srn: 'PES2UG22EC002' },
      { lg_id: 'LG007', g_name: 'Sunil Nair', relation: 'Father', address: 'BTM Layout, Bangalore', contact_info: '9876543216', srn: 'PES2UG22EC003' },
      { lg_id: 'LG008', g_name: 'Mukesh Mehta', relation: 'Father', address: 'Jayanagar, Bangalore', contact_info: '9876543217', srn: 'PES2UG23IT001' },
      { lg_id: 'LG009', g_name: 'Dinesh Singh', relation: 'Uncle', address: 'Malleshwaram, Bangalore', contact_info: '9876543218', srn: 'PES2UG23IT002' },
      { lg_id: 'LG010', g_name: 'Rakesh Desai', relation: 'Brother', address: 'Rajajinagar, Bangalore', contact_info: '9876543219', srn: 'PES2UG23IT003' },
      { lg_id: 'LG011', g_name: 'Vivek Kapoor', relation: 'Uncle', address: 'Yelahanka, Bangalore', contact_info: '9876543220', srn: 'PES2UG23IT004' },
      { lg_id: 'LG012', g_name: 'Prakash Rao', relation: 'Father', address: 'Banashankari, Bangalore', contact_info: '9876543221', srn: 'PES2UG23ME001' },
      { lg_id: 'LG013', g_name: 'Santosh Verma', relation: 'Brother', address: 'Vijayanagar, Bangalore', contact_info: '9876543222', srn: 'PES2UG23ME002' },
      { lg_id: 'LG014', g_name: 'Manoj Jain', relation: 'Uncle', address: 'Marathahalli, Bangalore', contact_info: '9876543223', srn: 'PES2UG23ME003' },
      { lg_id: 'LG015', g_name: 'Anil Gupta', relation: 'Uncle', address: 'Electronic City, Bangalore', contact_info: '9876543224', srn: 'PES2UG24CV001' },
      { lg_id: 'LG016', g_name: 'Vijay Joshi', relation: 'Father', address: 'Sarjapur Road, Bangalore', contact_info: '9876543225', srn: 'PES2UG24CV002' },
      { lg_id: 'LG017', g_name: 'Kiran Malhotra', relation: 'Brother', address: 'Old Airport Road, Bangalore', contact_info: '9876543226', srn: 'PES2UG24EE001' },
      { lg_id: 'LG018', g_name: 'Ravi Iyer', relation: 'Uncle', address: 'Bellandur, Bangalore', contact_info: '9876543227', srn: 'PES2UG24EE002' },
      { lg_id: 'LG019', g_name: 'Ashok Saxena', relation: 'Father', address: 'Hebbal, Bangalore', contact_info: '9876543228', srn: 'PES2UG25CS001' },
      { lg_id: 'LG020', g_name: 'Mohan Krishnan', relation: 'Uncle', address: 'RT Nagar, Bangalore', contact_info: '9876543229', srn: 'PES2UG25CS002' }
    ];

    for (const guardian of guardians) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO local_guardians (lg_id, g_name, relation, address, contact_info, srn) VALUES (?, ?, ?, ?, ?, ?)`,
          [guardian.lg_id, guardian.g_name, guardian.relation, guardian.address, guardian.contact_info, guardian.srn],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Local guardians created');

    // 6. Insert Room Allocations (20 students in 10 rooms)
    const allocations = [
      { allocation_id: 'RA001', srn: 'PES2UG22CS001', room_no: 'R101', allocation_date: '2022-08-01' },
      { allocation_id: 'RA002', srn: 'PES2UG22CS002', room_no: 'R101', allocation_date: '2022-08-01' },
      { allocation_id: 'RA003', srn: 'PES2UG22CS003', room_no: 'R102', allocation_date: '2022-08-01' },
      { allocation_id: 'RA004', srn: 'PES2UG22CS004', room_no: 'R102', allocation_date: '2022-08-01' },
      { allocation_id: 'RA005', srn: 'PES2UG22EC001', room_no: 'R103', allocation_date: '2022-08-01' },
      { allocation_id: 'RA006', srn: 'PES2UG22EC002', room_no: 'R103', allocation_date: '2022-08-01' },
      { allocation_id: 'RA007', srn: 'PES2UG22EC003', room_no: 'R104', allocation_date: '2022-08-01' },
      { allocation_id: 'RA008', srn: 'PES2UG23IT001', room_no: 'R104', allocation_date: '2023-08-01' },
      { allocation_id: 'RA009', srn: 'PES2UG23IT002', room_no: 'R105', allocation_date: '2023-08-01' },
      { allocation_id: 'RA010', srn: 'PES2UG23IT003', room_no: 'R105', allocation_date: '2023-08-01' },
      { allocation_id: 'RA011', srn: 'PES2UG23IT004', room_no: 'R106', allocation_date: '2023-08-01' },
      { allocation_id: 'RA012', srn: 'PES2UG23ME001', room_no: 'R106', allocation_date: '2023-08-01' },
      { allocation_id: 'RA013', srn: 'PES2UG23ME002', room_no: 'R107', allocation_date: '2023-08-01' },
      { allocation_id: 'RA014', srn: 'PES2UG23ME003', room_no: 'R107', allocation_date: '2023-08-01' },
      { allocation_id: 'RA015', srn: 'PES2UG24CV001', room_no: 'R108', allocation_date: '2024-08-01' },
      { allocation_id: 'RA016', srn: 'PES2UG24CV002', room_no: 'R108', allocation_date: '2024-08-01' },
      { allocation_id: 'RA017', srn: 'PES2UG24EE001', room_no: 'R109', allocation_date: '2024-08-01' },
      { allocation_id: 'RA018', srn: 'PES2UG24EE002', room_no: 'R109', allocation_date: '2024-08-01' },
      { allocation_id: 'RA019', srn: 'PES2UG25CS001', room_no: 'R110', allocation_date: '2025-08-01' },
      { allocation_id: 'RA020', srn: 'PES2UG25CS002', room_no: 'R110', allocation_date: '2025-08-01' }
    ];

    for (const allocation of allocations) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO room_allocations (allocation_id, srn, room_no, allocation_date) VALUES (?, ?, ?, ?)`,
          [allocation.allocation_id, allocation.srn, allocation.room_no, allocation.allocation_date],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Room allocations created');

    // 7. Insert Mess Assignments (20 students)
    const messAssignments = [
      { srn: 'PES2UG22CS001', mess_id: 'M1' },
      { srn: 'PES2UG22CS002', mess_id: 'M1' },
      { srn: 'PES2UG22CS003', mess_id: 'M2' },
      { srn: 'PES2UG22CS004', mess_id: 'M2' },
      { srn: 'PES2UG22EC001', mess_id: 'M1' },
      { srn: 'PES2UG22EC002', mess_id: 'M1' },
      { srn: 'PES2UG22EC003', mess_id: 'M2' },
      { srn: 'PES2UG23IT001', mess_id: 'M2' },
      { srn: 'PES2UG23IT002', mess_id: 'M1' },
      { srn: 'PES2UG23IT003', mess_id: 'M1' },
      { srn: 'PES2UG23IT004', mess_id: 'M2' },
      { srn: 'PES2UG23ME001', mess_id: 'M2' },
      { srn: 'PES2UG23ME002', mess_id: 'M1' },
      { srn: 'PES2UG23ME003', mess_id: 'M1' },
      { srn: 'PES2UG24CV001', mess_id: 'M2' },
      { srn: 'PES2UG24CV002', mess_id: 'M2' },
      { srn: 'PES2UG24EE001', mess_id: 'M1' },
      { srn: 'PES2UG24EE002', mess_id: 'M1' },
      { srn: 'PES2UG25CS001', mess_id: 'M2' },
      { srn: 'PES2UG25CS002', mess_id: 'M2' }
    ];

    for (const assignment of messAssignments) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO student_mess (srn, mess_id) VALUES (?, ?)`,
          [assignment.srn, assignment.mess_id],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Mess assignments created');

    // 8. Insert Attendance Records (last 3 days)
    const today = new Date();
    const attendanceRecords = [];
    
    for (let i = 0; i < 3; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      students.forEach((student, index) => {
        const status = Math.random() > 0.2 ? 'Present' : 'Absent';
        const roomNo = 'R' + (Math.floor(index / 2) + 101);
        const absenceAlert = status === 'Absent' ? 'Y' : 'N';
        
        attendanceRecords.push({
          attendance_id: `ATT${String(attendanceRecords.length + 1).padStart(3, '0')}`,
          srn: student.srn,
          date: dateStr,
          status: status,
          absence_alert: absenceAlert,
          room_no: roomNo
        });
      });
    }

    for (const record of attendanceRecords) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR IGNORE INTO attendance (attendance_id, srn, date, status, absence_alert, room_no) VALUES (?, ?, ?, ?, ?, ?)`,
          [record.attendance_id, record.srn, record.date, record.status, record.absence_alert, record.room_no],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }
    console.log('✓ Attendance records created (last 3 days)');

    // 9. Insert Mess Bills for last 6 months
    const monthsToGenerate = 6;
    let billCounter = 1;
    
    for (let monthOffset = 0; monthOffset < monthsToGenerate; monthOffset++) {
      const date = new Date();
      date.setMonth(date.getMonth() - monthOffset);
      const monthName = date.toLocaleString('default', { month: 'long' });
      const year = date.getFullYear();
      
      for (let i = 0; i < students.length; i++) {
        const billAmount = 2500 + (Math.random() * 500); // Random between 2500-3000
        // Current month: mix of Paid/Unpaid/Pending, older months: mostly Paid
        let billStatus;
        if (monthOffset === 0) {
          // Current month: 40% Paid, 30% Unpaid, 30% Pending
          const rand = Math.random();
          billStatus = rand < 0.4 ? 'Paid' : rand < 0.7 ? 'Unpaid' : 'Pending';
        } else {
          // Older months: 80% Paid, 20% Unpaid
          billStatus = Math.random() < 0.8 ? 'Paid' : 'Unpaid';
        }
        
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT OR IGNORE INTO mess_bills (bill_id, srn, month, year, amount, status) VALUES (?, ?, ?, ?, ?, ?)`,
            [`BILL${String(billCounter).padStart(4, '0')}`, students[i].srn, monthName, year, billAmount.toFixed(2), billStatus],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
        billCounter++;
      }
    }
    console.log(`✓ Mess bills created for last ${monthsToGenerate} months`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\nLogin Credentials:');
    console.log('Email: admin@hostel.com');
    console.log('Password: admin123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seed function
seedData();

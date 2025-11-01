const express = require('express');
const router = express.Router();
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private
router.get('/stats', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  const stats = {};
  const queries = [
    // Student stats
    { key: 'totalStudents', query: 'SELECT COUNT(*) as count FROM students' },
    { key: 'studentsWithRoom', query: 'SELECT COUNT(DISTINCT srn) as count FROM room_allocations' },
    { key: 'studentsWithMess', query: 'SELECT COUNT(*) as count FROM student_mess' },
    
    // Room stats
    { key: 'totalRooms', query: 'SELECT COUNT(*) as count FROM rooms' },
    { key: 'totalCapacity', query: 'SELECT SUM(capacity) as count FROM rooms' },
    { key: 'totalOccupied', query: 'SELECT SUM(occupied) as count FROM rooms' },
    { key: 'emptyRooms', query: 'SELECT COUNT(*) as count FROM rooms WHERE occupied = 0' },
    
    // Attendance stats (today)
    { key: 'attendanceTotal', query: 'SELECT COUNT(*) as count FROM students' },
    { key: 'attendancePresent', query: `SELECT COUNT(*) as count FROM attendance WHERE date = '${today}' AND status = 'Present'` },
    { key: 'attendanceAbsent', query: `SELECT COUNT(*) as count FROM attendance WHERE date = '${today}' AND status = 'Absent'` },
    { key: 'attendanceLeave', query: `SELECT COUNT(*) as count FROM attendance WHERE date = '${today}' AND status = 'Leave'` },
    
    // Mess bills stats
    { key: 'totalBills', query: 'SELECT COUNT(*) as count FROM mess_bills' },
    { key: 'paidBills', query: `SELECT COUNT(*) as count FROM mess_bills WHERE status = 'Paid'` },
    { key: 'pendingBills', query: `SELECT COUNT(*) as count FROM mess_bills WHERE status != 'Paid'` },
    { key: 'totalBillAmount', query: 'SELECT SUM(amount) as count FROM mess_bills' },
    { key: 'paidAmount', query: `SELECT SUM(amount) as count FROM mess_bills WHERE status = 'Paid'` },
    { key: 'pendingAmount', query: `SELECT SUM(amount) as count FROM mess_bills WHERE status != 'Paid'` }
  ];

  let completed = 0;
  
  queries.forEach(({ key, query }) => {
    db.get(query, (err, result) => {
      if (!err && result) {
        stats[key] = result.count || 0;
      } else {
        stats[key] = 0;
      }
      
      completed++;
      
      if (completed === queries.length) {
        // Calculate derived stats
        stats.availableCapacity = stats.totalCapacity - stats.totalOccupied;
        stats.occupancyRate = stats.totalCapacity > 0 
          ? Math.round((stats.totalOccupied / stats.totalCapacity) * 100) 
          : 0;
        stats.attendanceRate = stats.attendanceTotal > 0 
          ? Math.round((stats.attendancePresent / stats.attendanceTotal) * 100) 
          : 0;
        stats.attendanceDate = today;
        
        res.json({
          success: true,
          data: stats
        });
      }
    });
  });
});

// @route   GET /api/dashboard/recent
// @desc    Get recent activities
// @access  Private
router.get('/recent', auth, (req, res) => {
  const limit = req.query.limit || 10;
  
  const recentData = {};
  let completed = 0;
  const totalQueries = 3;

  // Recent students
  db.all(
    `SELECT id, srn, name, batch, course, created_at 
     FROM students 
     ORDER BY created_at DESC 
     LIMIT ?`,
    [limit],
    (err, students) => {
      if (!err) recentData.students = students;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: recentData });
      }
    }
  );

  // Recent room allocations
  db.all(
    `SELECT ra.*, s.name, s.batch, s.course
     FROM room_allocations ra
     JOIN students s ON ra.srn = s.srn
     ORDER BY ra.created_at DESC
     LIMIT ?`,
    [limit],
    (err, allocations) => {
      if (!err) recentData.allocations = allocations;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: recentData });
      }
    }
  );

  // Recent bills
  db.all(
    `SELECT mb.*, s.name, s.batch, s.course
     FROM mess_bills mb
     JOIN students s ON mb.srn = s.srn
     ORDER BY mb.created_at DESC
     LIMIT ?`,
    [limit],
    (err, bills) => {
      if (!err) recentData.bills = bills;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: recentData });
      }
    }
  );
});

// @route   GET /api/dashboard/charts
// @desc    Get chart data
// @access  Private
router.get('/charts', auth, (req, res) => {
  const charts = {};
  let completed = 0;
  const totalQueries = 4;

  // Students by batch
  db.all(
    `SELECT batch, COUNT(*) as count 
     FROM students 
     GROUP BY batch 
     ORDER BY batch`,
    (err, data) => {
      if (!err) charts.studentsByBatch = data;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: charts });
      }
    }
  );

  // Students by course
  db.all(
    `SELECT course, COUNT(*) as count 
     FROM students 
     GROUP BY course 
     ORDER BY count DESC`,
    (err, data) => {
      if (!err) charts.studentsByCourse = data;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: charts });
      }
    }
  );

  // Students by mess
  db.all(
    `SELECT m.mess_name, COUNT(sm.srn) as count
     FROM mess m
     LEFT JOIN student_mess sm ON m.mess_id = sm.mess_id
     GROUP BY m.mess_id, m.mess_name`,
    (err, data) => {
      if (!err) charts.studentsByMess = data;
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: charts });
      }
    }
  );

  // Room occupancy
  db.all(
    `SELECT 
       SUM(CASE WHEN occupied = 0 THEN 1 ELSE 0 END) as empty,
       SUM(CASE WHEN occupied > 0 AND occupied < capacity THEN 1 ELSE 0 END) as partial,
       SUM(CASE WHEN occupied >= capacity THEN 1 ELSE 0 END) as full
     FROM rooms`,
    (err, data) => {
      if (!err && data.length > 0) {
        charts.roomOccupancy = [
          { status: 'Empty', count: data[0].empty || 0 },
          { status: 'Partial', count: data[0].partial || 0 },
          { status: 'Full', count: data[0].full || 0 }
        ];
      }
      completed++;
      if (completed === totalQueries) {
        res.json({ success: true, data: charts });
      }
    }
  );
});

module.exports = router;

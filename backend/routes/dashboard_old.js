const express = require('express');
const router = express.Router();
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/dashboard
// @desc    Get dashboard overview
// @access  Private (Admin, Accountant)
router.get('/', auth, authorize('Admin', 'Accountant'), (req, res) => {
  const promises = [];

  // Total students
  promises.push(new Promise((resolve, reject) => {
    db.get(
      'SELECT COUNT(*) as total, COUNT(CASE WHEN is_active = 1 THEN 1 END) as active FROM students',
      [],
      (err, result) => err ? reject(err) : resolve({ students: result })
    );
  }));

  // Room occupancy
  promises.push(new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as total_rooms,
        SUM(total_beds) as total_beds,
        SUM(occupied_beds) as occupied_beds,
        ROUND(SUM(occupied_beds) * 100.0 / SUM(total_beds), 2) as occupancy_rate
       FROM rooms WHERE is_active = 1`,
      [],
      (err, result) => err ? reject(err) : resolve({ occupancy: result })
    );
  }));

  // Today's attendance
  promises.push(new Promise((resolve, reject) => {
    const today = new Date().toISOString().split('T')[0];
    db.get(
      `SELECT 
        COUNT(CASE WHEN status = 'Present' THEN 1 END) as present,
        COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent,
        COUNT(*) as total_marked
       FROM attendance WHERE date = ?`,
      [today],
      (err, result) => err ? reject(err) : resolve({ attendance: result })
    );
  }));

  // Pending dues
  promises.push(new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as pending_bills,
        COALESCE(SUM(total_amount), 0) as total_dues
       FROM mess_bills WHERE status != 'Paid'`,
      [],
      (err, result) => err ? reject(err) : resolve({ dues: result })
    );
  }));

  // This month payments
  promises.push(new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as payment_count,
        COALESCE(SUM(amount), 0) as total_collected
       FROM payments 
       WHERE strftime('%Y-%m', payment_date) = strftime('%Y-%m', 'now')
       AND status = 'Completed'`,
      [],
      (err, result) => err ? reject(err) : resolve({ payments: result })
    );
  }));

  // Complaints
  promises.push(new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        COUNT(*) as total_complaints,
        COUNT(CASE WHEN status IN ('Open', 'Assigned', 'InProgress') THEN 1 END) as pending_complaints
       FROM complaints`,
      [],
      (err, result) => err ? reject(err) : resolve({ complaints: result })
    );
  }));

  // Active visitors
  promises.push(new Promise((resolve, reject) => {
    db.get(
      'SELECT COUNT(*) as active_visitors FROM visitors WHERE check_out_time IS NULL',
      [],
      (err, result) => err ? reject(err) : resolve({ visitors: result })
    );
  }));

  Promise.all(promises)
    .then(results => {
      const dashboard = {};
      results.forEach(result => {
        Object.assign(dashboard, result);
      });

      res.json({
        success: true,
        data: dashboard
      });
    })
    .catch(error => {
      console.error('Dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching dashboard data'
      });
    });
});

// @route   GET /api/dashboard/recent-activities
// @desc    Get recent activities
// @access  Private (Admin)
router.get('/recent-activities', auth, authorize('Admin'), (req, res) => {
  const activities = [];

  // Recent payments
  db.all(
    `SELECT 'payment' as type, p.id, p.created_at as timestamp,
            s.first_name || ' ' || s.last_name as student_name,
            'Payment of ₹' || p.amount || ' received' as description
     FROM payments p
     JOIN students s ON p.student_id = s.id
     ORDER BY p.created_at DESC LIMIT 5`,
    [],
    (err, payments) => {
      if (!err) activities.push(...payments);

      // Recent complaints
      db.all(
        `SELECT 'complaint' as type, c.id, c.reported_date as timestamp,
                s.first_name || ' ' || s.last_name as student_name,
                'Complaint: ' || c.title as description
         FROM complaints c
         JOIN students s ON c.student_id = s.id
         ORDER BY c.reported_date DESC LIMIT 5`,
        [],
        (err, complaints) => {
          if (!err) activities.push(...complaints);

          // Recent allocations
          db.all(
            `SELECT 'allocation' as type, ba.id, ba.created_at as timestamp,
                    s.first_name || ' ' || s.last_name as student_name,
                    'Allocated to Room ' || r.room_number as description
             FROM bed_allocations ba
             JOIN students s ON ba.student_id = s.id
             JOIN rooms r ON ba.room_id = r.id
             WHERE ba.is_active = 1
             ORDER BY ba.created_at DESC LIMIT 5`,
            [],
            (err, allocations) => {
              if (!err) activities.push(...allocations);

              // Sort all activities by timestamp
              activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

              res.json({
                success: true,
                data: activities.slice(0, 10)
              });
            }
          );
        }
      );
    }
  );
});

// @route   GET /api/dashboard/charts/monthly-revenue
// @desc    Get monthly revenue chart data
// @access  Private (Admin, Accountant)
router.get('/charts/monthly-revenue',
  auth,
  authorize('Admin', 'Accountant'),
  (req, res) => {
    const query = `
      SELECT 
        strftime('%Y-%m', payment_date) as month,
        SUM(amount) as total_revenue
      FROM payments
      WHERE payment_date >= date('now', '-12 months')
      AND status = 'Completed'
      GROUP BY month
      ORDER BY month
    `;

    db.all(query, [], (err, data) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error fetching revenue data'
        });
      }

      res.json({
        success: true,
        data: data
      });
    });
  }
);

// @route   GET /api/dashboard/charts/attendance-rate
// @desc    Get attendance rate chart data
// @access  Private (Admin)
router.get('/charts/attendance-rate', auth, authorize('Admin'), (req, res) => {
  const query = `
    SELECT 
      date,
      COUNT(CASE WHEN status = 'Present' THEN 1 END) * 100.0 / COUNT(*) as attendance_rate
    FROM attendance
    WHERE date >= date('now', '-30 days')
    GROUP BY date
    ORDER BY date
  `;

  db.all(query, [], (err, data) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance data'
      });
    }

    res.json({
      success: true,
      data: data
    });
  });
});

// @route   GET /api/dashboard/charts/complaints-by-category
// @desc    Get complaints by category
// @access  Private (Admin)
router.get('/charts/complaints-by-category', auth, authorize('Admin'), (req, res) => {
  const query = `
    SELECT 
      category,
      COUNT(*) as count
    FROM complaints
    WHERE reported_date >= date('now', '-30 days')
    GROUP BY category
    ORDER BY count DESC
  `;

  db.all(query, [], (err, data) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching complaints data'
      });
    }

    res.json({
      success: true,
      data: data
    });
  });
});

module.exports = router;

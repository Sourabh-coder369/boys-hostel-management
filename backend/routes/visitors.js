const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/visitors
// @desc    Get all visitors
// @access  Private
router.get('/', auth, (req, res) => {
  const { student_id, date, checked_out } = req.query;
  
  let query = `
    SELECT v.*, s.student_id as student_code, s.first_name, s.last_name,
           s.roll_no, r.room_number, u.username as approved_by_name
    FROM visitors v
    JOIN students s ON v.student_id = s.id
    LEFT JOIN bed_allocations ba ON s.id = ba.student_id AND ba.is_active = 1
    LEFT JOIN rooms r ON ba.room_id = r.id
    LEFT JOIN users u ON v.approved_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (student_id) {
    query += ' AND v.student_id = ?';
    params.push(student_id);
  }

  if (date) {
    query += ' AND DATE(v.check_in_time) = ?';
    params.push(date);
  }

  if (checked_out === 'false') {
    query += ' AND v.check_out_time IS NULL';
  } else if (checked_out === 'true') {
    query += ' AND v.check_out_time IS NOT NULL';
  }

  query += ' ORDER BY v.check_in_time DESC';

  db.all(query, params, (err, visitors) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching visitors'
      });
    }

    res.json({
      success: true,
      data: visitors
    });
  });
});

// @route   GET /api/visitors/active
// @desc    Get currently active visitors (not checked out)
// @access  Private (Gatekeeper, Admin)
router.get('/active', auth, authorize('Gatekeeper', 'Admin'), (req, res) => {
  const query = `
    SELECT v.*, s.student_id as student_code, s.first_name, s.last_name,
           s.roll_no, r.room_number
    FROM visitors v
    JOIN students s ON v.student_id = s.id
    LEFT JOIN bed_allocations ba ON s.id = ba.student_id AND ba.is_active = 1
    LEFT JOIN rooms r ON ba.room_id = r.id
    WHERE v.check_out_time IS NULL
    ORDER BY v.check_in_time DESC
  `;

  db.all(query, [], (err, visitors) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching active visitors'
      });
    }

    res.json({
      success: true,
      data: visitors
    });
  });
});

// @route   POST /api/visitors/check-in
// @desc    Check in a visitor
// @access  Private (Gatekeeper, Admin)
router.post('/check-in',
  auth,
  authorize('Gatekeeper', 'Admin'),
  [
    body('student_id').isInt().withMessage('Student ID is required'),
    body('visitor_name').trim().notEmpty().withMessage('Visitor name is required'),
    body('visitor_phone').trim().notEmpty().withMessage('Visitor phone is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const {
      student_id, visitor_name, visitor_phone, visitor_id_type,
      visitor_id_number, purpose, notes
    } = req.body;

    const checkInTime = new Date().toISOString();

    db.run(
      `INSERT INTO visitors (
        student_id, visitor_name, visitor_phone, visitor_id_type,
        visitor_id_number, purpose, check_in_time, approved_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        student_id, visitor_name, visitor_phone, visitor_id_type,
        visitor_id_number, purpose, checkInTime, req.user.id, notes
      ],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error checking in visitor'
          });
        }

        res.status(201).json({
          success: true,
          message: 'Visitor checked in successfully',
          data: {
            id: this.lastID,
            check_in_time: checkInTime
          }
        });
      }
    );
  }
);

// @route   PUT /api/visitors/:id/check-out
// @desc    Check out a visitor
// @access  Private (Gatekeeper, Admin)
router.put('/:id/check-out',
  auth,
  authorize('Gatekeeper', 'Admin'),
  (req, res) => {
    const { notes } = req.body;
    const checkOutTime = new Date().toISOString();

    db.run(
      `UPDATE visitors SET
        check_out_time = ?,
        notes = COALESCE(?, notes)
      WHERE id = ? AND check_out_time IS NULL`,
      [checkOutTime, notes, req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error checking out visitor'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: 'Visitor not found or already checked out'
          });
        }

        res.json({
          success: true,
          message: 'Visitor checked out successfully',
          data: {
            check_out_time: checkOutTime
          }
        });
      }
    );
  }
);

// @route   GET /api/visitors/stats
// @desc    Get visitor statistics
// @access  Private (Admin, Gatekeeper)
router.get('/stats', auth, authorize('Admin', 'Gatekeeper'), (req, res) => {
  const query = `
    SELECT 
      COUNT(*) as total_visitors,
      COUNT(CASE WHEN DATE(check_in_time) = DATE('now') THEN 1 END) as today_visitors,
      COUNT(CASE WHEN check_out_time IS NULL THEN 1 END) as active_visitors,
      COUNT(CASE WHEN DATE(check_in_time) >= DATE('now', '-7 days') THEN 1 END) as week_visitors
    FROM visitors
  `;

  db.get(query, [], (err, stats) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching statistics'
      });
    }

    res.json({
      success: true,
      data: stats
    });
  });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');
const { Parser } = require('json2csv');

// @route   GET /api/attendance
// @desc    Get attendance records
// @access  Private
router.get('/', auth, (req, res) => {
  const { date, student_id, status, start_date, end_date } = req.query;
  
  let query = `
    SELECT a.*, s.student_id as student_code, s.first_name, s.last_name, s.roll_no
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    query += ' AND a.date = ?';
    params.push(date);
  }

  if (student_id) {
    query += ' AND a.student_id = ?';
    params.push(student_id);
  }

  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }

  if (start_date && end_date) {
    query += ' AND a.date BETWEEN ? AND ?';
    params.push(start_date, end_date);
  }

  query += ' ORDER BY a.date DESC, s.first_name';

  db.all(query, params, (err, records) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance'
      });
    }

    res.json({
      success: true,
      data: records
    });
  });
});

// @route   GET /api/attendance/today
// @desc    Get today's attendance with all active students
// @access  Private
router.get('/today', auth, (req, res) => {
  const { date } = req.query;
  const selectedDate = date || new Date().toISOString().split('T')[0];

  const query = `
    SELECT 
      s.id as student_id,
      s.student_id as enrollment_number,
      s.roll_no,
      s.first_name || ' ' || s.last_name as full_name,
      s.photo_url,
      NULL as room_number,
      COALESCE(a.status, 'Absent') as status,
      a.check_in_time,
      a.check_out_time,
      a.method
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id AND a.date = ?
    WHERE s.is_active = 1
    ORDER BY s.first_name, s.last_name
  `;

  db.all(query, [selectedDate], (err, records) => {
    if (err) {
      console.error('Error fetching attendance:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance'
      });
    }

    // Calculate stats
    const total = records.length;
    const present = records.filter(r => r.status === 'Present').length;
    const absent = total - present;

    res.json({
      success: true,
      data: {
        attendance: records,
        stats: {
          total,
          present,
          absent
        }
      },
      date: selectedDate
    });
  });
});

// @route   POST /api/attendance/mark
// @desc    Mark attendance for a student
// @access  Private (Admin, Gatekeeper, MessStaff)
router.post('/mark',
  auth,
  authorize('Admin', 'Gatekeeper', 'MessStaff'),
  [
    body('student_id').isInt().withMessage('Student ID is required'),
    body('date').isISO8601().withMessage('Valid date is required'),
    body('status').isIn(['Present', 'Absent', 'Leave', 'Late']).withMessage('Invalid status')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { student_id, date, status, check_in_time, check_out_time, method, notes } = req.body;

    db.run(
      `INSERT INTO attendance (student_id, date, status, check_in_time, check_out_time, method, marked_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(student_id, date) 
       DO UPDATE SET
         status = excluded.status,
         check_in_time = excluded.check_in_time,
         check_out_time = excluded.check_out_time,
         method = excluded.method,
         marked_by = excluded.marked_by,
         notes = excluded.notes,
         updated_at = CURRENT_TIMESTAMP`,
      [student_id, date, status, check_in_time, check_out_time, method || 'Manual', req.user.id, notes],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error marking attendance'
          });
        }

        res.json({
          success: true,
          message: 'Attendance marked successfully'
        });
      }
    );
  }
);

// @route   POST /api/attendance/bulk-mark
// @desc    Bulk mark attendance
// @access  Private (Admin, Gatekeeper)
router.post('/bulk-mark',
  auth,
  authorize('Admin', 'Gatekeeper'),
  [
    body('date').isISO8601().withMessage('Valid date is required'),
    body('student_ids').isArray().withMessage('Student IDs must be an array'),
    body('status').isIn(['Present', 'Absent', 'Leave', 'Late']).withMessage('Invalid status')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { student_ids, date, status, method } = req.body;

    db.serialize(() => {
      const stmt = db.prepare(`
        INSERT INTO attendance (student_id, date, status, method, marked_by)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(student_id, date) 
        DO UPDATE SET
          status = excluded.status,
          method = excluded.method,
          marked_by = excluded.marked_by,
          updated_at = CURRENT_TIMESTAMP
      `);

      let errors = 0;
      student_ids.forEach(student_id => {
        stmt.run([student_id, date, status, method || 'Manual', req.user.id], (err) => {
          if (err) errors++;
        });
      });

      stmt.finalize((err) => {
        if (err || errors > 0) {
          return res.status(500).json({
            success: false,
            message: `Error marking attendance. ${errors} records failed.`
          });
        }

        res.json({
          success: true,
          message: `Attendance marked for ${student_ids.length} students`
        });
      });
    });
  }
);

// @route   POST /api/attendance/mark-all-present
// @desc    Mark all active students as present
// @access  Private (Admin, Gatekeeper)
router.post('/mark-all-present',
  auth,
  authorize('Admin', 'Gatekeeper'),
  [
    body('date').isISO8601().withMessage('Valid date is required')
  ],
  (req, res) => {
    const { date } = req.body;

    // Get all active students
    db.all('SELECT id FROM students WHERE is_active = 1', [], (err, students) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error fetching students'
        });
      }

      db.serialize(() => {
        const stmt = db.prepare(`
          INSERT INTO attendance (student_id, date, status, method, marked_by)
          VALUES (?, ?, 'Present', 'Manual', ?)
          ON CONFLICT(student_id, date) 
          DO UPDATE SET
            status = 'Present',
            method = 'Manual',
            marked_by = excluded.marked_by,
            updated_at = CURRENT_TIMESTAMP
        `);

        students.forEach(student => {
          stmt.run([student.id, date, req.user.id]);
        });

        stmt.finalize((err) => {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Error marking attendance'
            });
          }

          res.json({
            success: true,
            message: `All ${students.length} students marked present`
          });
        });
      });
    });
  }
);

// @route   DELETE /api/attendance/:id
// @desc    Delete/unmark attendance
// @access  Private (Admin)
router.delete('/:id', auth, authorize('Admin'), (req, res) => {
  db.run('DELETE FROM attendance WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error deleting attendance'
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    res.json({
      success: true,
      message: 'Attendance deleted successfully'
    });
  });
});

// @route   GET /api/attendance/report
// @desc    Get attendance report
// @access  Private
router.get('/report', auth, (req, res) => {
  const { start_date, end_date, student_id } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({
      success: false,
      message: 'Start date and end date are required'
    });
  }

  let query = `
    SELECT 
      s.id, s.student_id, s.roll_no, s.first_name, s.last_name,
      COUNT(CASE WHEN a.status = 'Present' THEN 1 END) as present_days,
      COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent_days,
      COUNT(CASE WHEN a.status = 'Leave' THEN 1 END) as leave_days,
      COUNT(CASE WHEN a.status = 'Late' THEN 1 END) as late_days,
      COUNT(a.id) as total_marked_days,
      ROUND(COUNT(CASE WHEN a.status = 'Present' THEN 1 END) * 100.0 / COUNT(a.id), 2) as attendance_percentage
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id AND a.date BETWEEN ? AND ?
    WHERE s.is_active = 1
  `;
  const params = [start_date, end_date];

  if (student_id) {
    query += ' AND s.id = ?';
    params.push(student_id);
  }

  query += ' GROUP BY s.id ORDER BY s.first_name, s.last_name';

  db.all(query, params, (err, report) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error generating report'
      });
    }

    res.json({
      success: true,
      data: report,
      period: { start_date, end_date }
    });
  });
});

// @route   GET /api/attendance/export
// @desc    Export attendance to CSV
// @access  Private
router.get('/export', auth, async (req, res) => {
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({
      success: false,
      message: 'Start date and end date are required'
    });
  }

  const query = `
    SELECT 
      a.date, s.student_id, s.roll_no, s.first_name, s.last_name,
      a.status, a.check_in_time, a.check_out_time, a.method
    FROM attendance a
    JOIN students s ON a.student_id = s.id
    WHERE a.date BETWEEN ? AND ?
    ORDER BY a.date, s.first_name
  `;

  db.all(query, [start_date, end_date], (err, records) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance'
      });
    }

    try {
      const parser = new Parser();
      const csv = parser.parse(records);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=attendance_${start_date}_to_${end_date}.csv`);
      res.send(csv);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error generating CSV'
      });
    }
  });
});

module.exports = router;

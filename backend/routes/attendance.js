const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/attendance
// @desc    Get attendance records
// @access  Private
router.get('/', auth, (req, res) => {
  const { date, srn, status, start_date, end_date, page = 1, limit = 100 } = req.query;
  
  let query = `
    SELECT 
      a.id,
      a.attendance_id,
      a.srn,
      a.date,
      a.status,
      a.absence_alert,
      a.room_no,
      a.created_at,
      s.name,
      s.batch,
      s.course
    FROM attendance a
    JOIN students s ON a.srn = s.srn
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    query += ' AND a.date = ?';
    params.push(date);
  }

  if (srn) {
    query += ' AND a.srn = ?';
    params.push(srn);
  }

  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }

  if (start_date && end_date) {
    query += ' AND a.date BETWEEN ? AND ?';
    params.push(start_date, end_date);
  }

  query += ' ORDER BY a.date DESC, s.name';
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, records) => {
    if (err) {
      console.error('Error fetching attendance:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance'
      });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM attendance a WHERE 1=1';
    const countParams = [];
    
    if (date) {
      countQuery += ' AND a.date = ?';
      countParams.push(date);
    }
    if (srn) {
      countQuery += ' AND a.srn = ?';
      countParams.push(srn);
    }
    if (status) {
      countQuery += ' AND a.status = ?';
      countParams.push(status);
    }
    if (start_date && end_date) {
      countQuery += ' AND a.date BETWEEN ? AND ?';
      countParams.push(start_date, end_date);
    }

    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        console.error('Error counting attendance:', err);
        return res.status(500).json({
          success: false,
          message: 'Error counting attendance'
        });
      }
      const total = result ? result.total : 0;
      res.json({
        success: true,
        data: {
          records: records,
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
});

// @route   GET /api/attendance/today
// @desc    Get today's attendance (or specific date if provided)
// @access  Private
router.get('/today', auth, (req, res) => {
  const { date } = req.query;
  const targetDate = date || new Date().toISOString().split('T')[0];
  
  const query = `
    SELECT 
      s.id,
      s.srn,
      s.name,
      s.batch,
      s.course,
      ra.room_no,
      a.id as attendance_id,
      a.status,
      a.absence_alert
    FROM students s
    LEFT JOIN room_allocations ra ON s.srn = ra.srn
    LEFT JOIN attendance a ON s.srn = a.srn AND a.date = ?
    ORDER BY s.name
  `;

  db.all(query, [targetDate], (err, students) => {
    if (err) {
      console.error('Error fetching today attendance:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching attendance'
      });
    }

    res.json({
      success: true,
      data: {
        date: targetDate,
        students: students
      }
    });
  });
});

// @route   POST /api/attendance
// @desc    Mark attendance
// @access  Private
router.post('/',
  auth,
  [
    body('srn').trim().notEmpty().withMessage('Student SRN is required'),
    body('date').isDate().withMessage('Valid date is required'),
    body('status').isIn(['Present', 'Absent', 'Leave']).withMessage('Valid status is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { srn, date, status } = req.body;

    // Check if student exists and get room
    const studentQuery = `
      SELECT s.srn, ra.room_no
      FROM students s
      LEFT JOIN room_allocations ra ON s.srn = ra.srn
      WHERE s.srn = ?
    `;

    db.get(studentQuery, [srn], (err, student) => {
      if (err) {
        console.error('Error checking student:', err);
        return res.status(500).json({
          success: false,
          message: 'Error checking student'
        });
      }

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Check if attendance already marked
      db.get('SELECT id FROM attendance WHERE srn = ? AND date = ?', [srn, date], (err, existing) => {
        if (err) {
          console.error('Error checking attendance:', err);
          return res.status(500).json({
            success: false,
            message: 'Error checking attendance'
          });
        }

        const absence_alert = status === 'Absent' ? 'Y' : 'N';

        if (existing) {
          // Update existing attendance
          const updateQuery = `UPDATE attendance 
                              SET status = ?, absence_alert = ?, room_no = ?
                              WHERE srn = ? AND date = ?`;
          
          db.run(updateQuery, [status, absence_alert, student.room_no, srn, date], function(err) {
            if (err) {
              console.error('Error updating attendance:', err);
              return res.status(500).json({
                success: false,
                message: 'Error updating attendance'
              });
            }

            res.json({
              success: true,
              message: 'Attendance updated successfully'
            });
          });
        } else {
          // Generate attendance ID - get max ID to avoid duplicates
          db.get('SELECT MAX(CAST(SUBSTR(attendance_id, 4) AS INTEGER)) as max_id FROM attendance WHERE attendance_id LIKE "ATT%"', (err, result) => {
            if (err) {
              console.error('Error getting max attendance ID:', err);
            }
            const nextNum = (result?.max_id || 0) + 1;
            const attendance_id = `ATT${String(nextNum).padStart(3, '0')}`;

            // Insert new attendance
            const insertQuery = `INSERT INTO attendance (attendance_id, srn, date, status, absence_alert, room_no)
                                VALUES (?, ?, ?, ?, ?, ?)`;
            
            db.run(insertQuery, [attendance_id, srn, date, status, absence_alert, student.room_no], function(err) {
              if (err) {
                console.error('Error marking attendance:', err);
                return res.status(500).json({
                  success: false,
                  message: 'Error marking attendance'
                });
              }

              res.status(201).json({
                success: true,
                message: 'Attendance marked successfully',
                data: {
                  id: this.lastID,
                  attendance_id,
                  srn,
                  date,
                  status
                }
              });
            });
          });
        }
      });
    });
  }
);

// @route   POST /api/attendance/bulk
// @desc    Mark bulk attendance
// @access  Private
router.post('/bulk',
  auth,
  [
    body('date').isDate().withMessage('Valid date is required'),
    body('attendances').isArray().withMessage('Attendances must be an array'),
    body('attendances.*.srn').trim().notEmpty().withMessage('Student SRN is required'),
    body('attendances.*.status').isIn(['Present', 'Absent', 'Leave']).withMessage('Valid status is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { date, attendances } = req.body;
    let successCount = 0;
    let errorCount = 0;

    for (const att of attendances) {
      try {
        const { srn, status } = att;
        
        // Get student room
        const studentQuery = `
          SELECT s.srn, ra.room_no
          FROM students s
          LEFT JOIN room_allocations ra ON s.srn = ra.srn
          WHERE s.srn = ?
        `;

        const student = await new Promise((resolve, reject) => {
          db.get(studentQuery, [srn], (err, row) => {
            if (err) reject(err);
            else resolve(row);
          });
        });

        if (!student) {
          errorCount++;
          continue;
        }

        const absence_alert = status === 'Absent' ? 'Y' : 'N';

        // Check if exists
        const existing = await new Promise((resolve, reject) => {
          db.get('SELECT id FROM attendance WHERE srn = ? AND date = ?', [srn, date], (err, row) => {
            if (err) reject(err);
            else resolve(row);
          });
        });

        if (existing) {
          // Update
          await new Promise((resolve, reject) => {
            db.run(
              'UPDATE attendance SET status = ?, absence_alert = ?, room_no = ? WHERE srn = ? AND date = ?',
              [status, absence_alert, student.room_no, srn, date],
              (err) => {
                if (err) reject(err);
                else resolve();
              }
            );
          });
        } else {
          // Insert - get max ID to avoid duplicates
          const maxIdResult = await new Promise((resolve, reject) => {
            db.get('SELECT MAX(CAST(SUBSTR(attendance_id, 4) AS INTEGER)) as max_id FROM attendance WHERE attendance_id LIKE "ATT%"', (err, row) => {
              if (err) reject(err);
              else resolve(row);
            });
          });
          
          const nextNum = (maxIdResult?.max_id || 0) + successCount + 1;
          const attendance_id = `ATT${String(nextNum).padStart(3, '0')}`;

          await new Promise((resolve, reject) => {
            db.run(
              'INSERT INTO attendance (attendance_id, srn, date, status, absence_alert, room_no) VALUES (?, ?, ?, ?, ?, ?)',
              [attendance_id, srn, date, status, absence_alert, student.room_no],
              (err) => {
                if (err) reject(err);
                else resolve();
              }
            );
          });
        }

        successCount++;
      } catch (error) {
        console.error('Error processing attendance:', error);
        errorCount++;
      }
    }

    res.json({
      success: true,
      message: `Attendance marked for ${successCount} students${errorCount > 0 ? `, ${errorCount} errors` : ''}`,
      data: {
        successful: successCount,
        errors: errorCount
      }
    });
  }
);

// @route   GET /api/attendance/stats/summary
// @desc    Get attendance statistics
// @access  Private
router.get('/stats/summary', auth, (req, res) => {
  const { start_date, end_date } = req.query;
  const today = new Date().toISOString().split('T')[0];
  
  const queries = {
    todayTotal: `SELECT COUNT(DISTINCT s.id) as count FROM students s`,
    todayPresent: `SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = 'Present'`,
    todayAbsent: `SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = 'Absent'`,
    todayLeave: `SELECT COUNT(*) as count FROM attendance WHERE date = ? AND status = 'Leave'`,
    todayUnmarked: `SELECT COUNT(*) as count FROM students s 
                    WHERE NOT EXISTS (SELECT 1 FROM attendance a WHERE a.srn = s.srn AND a.date = ?)`
  };

  const stats = { date: today };
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  // Total students
  db.get(queries.todayTotal, (err, result) => {
    if (!err) stats.total = result.count;
    completed++;
    if (completed === totalQueries) res.json({ success: true, data: stats });
  });

  // Present
  db.get(queries.todayPresent, [today], (err, result) => {
    if (!err) stats.present = result.count;
    completed++;
    if (completed === totalQueries) res.json({ success: true, data: stats });
  });

  // Absent
  db.get(queries.todayAbsent, [today], (err, result) => {
    if (!err) stats.absent = result.count;
    completed++;
    if (completed === totalQueries) res.json({ success: true, data: stats });
  });

  // Leave
  db.get(queries.todayLeave, [today], (err, result) => {
    if (!err) stats.leave = result.count;
    completed++;
    if (completed === totalQueries) res.json({ success: true, data: stats });
  });

  // Unmarked
  db.get(queries.todayUnmarked, [today], (err, result) => {
    if (!err) stats.unmarked = result.count;
    completed++;
    if (completed === totalQueries) {
      stats.presentPercentage = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;
      res.json({ success: true, data: stats });
    }
  });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/mess
// @desc    Get all mess halls
// @access  Private
router.get('/', auth, (req, res) => {
  const query = `SELECT * FROM mess ORDER BY mess_name`;

  db.all(query, (err, messHalls) => {
    if (err) {
      console.error('Error fetching mess halls:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching mess halls'
      });
    }

    res.json({
      success: true,
      data: messHalls
    });
  });
});

// @route   GET /api/mess/assignments
// @desc    Get mess assignments
// @access  Private
router.get('/assignments', auth, (req, res) => {
  const { mess_id, srn } = req.query;
  
  let query = `
    SELECT 
      sm.srn,
      sm.mess_id,
      s.name,
      s.batch,
      s.course,
      m.mess_name,
      sm.created_at
    FROM student_mess sm
    JOIN students s ON sm.srn = s.srn
    JOIN mess m ON sm.mess_id = m.mess_id
    WHERE 1=1
  `;
  const params = [];

  if (mess_id) {
    query += ' AND sm.mess_id = ?';
    params.push(mess_id);
  }

  if (srn) {
    query += ' AND sm.srn = ?';
    params.push(srn);
  }

  query += ' ORDER BY m.mess_name, s.name';

  db.all(query, params, (err, assignments) => {
    if (err) {
      console.error('Error fetching mess assignments:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching mess assignments'
      });
    }

    res.json({
      success: true,
      data: assignments
    });
  });
});

// @route   POST /api/mess/assign
// @desc    Assign student to mess
// @access  Private
router.post('/assign',
  auth,
  [
    body('srn').trim().notEmpty().withMessage('Student SRN is required'),
    body('mess_id').trim().notEmpty().withMessage('Mess ID is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { srn, mess_id } = req.body;

    // Check if student exists
    db.get('SELECT * FROM students WHERE srn = ?', [srn], (err, student) => {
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

      // Check if mess exists
      db.get('SELECT * FROM mess WHERE mess_id = ?', [mess_id], (err, mess) => {
        if (err) {
          console.error('Error checking mess:', err);
          return res.status(500).json({
            success: false,
            message: 'Error checking mess'
          });
        }

        if (!mess) {
          return res.status(404).json({
            success: false,
            message: 'Mess not found'
          });
        }

        // Check if student already has assignment
        db.get('SELECT * FROM student_mess WHERE srn = ?', [srn], (err, existing) => {
          if (err) {
            console.error('Error checking assignment:', err);
            return res.status(500).json({
              success: false,
              message: 'Error checking assignment'
            });
          }

          if (existing) {
            // Update existing assignment
            db.run('UPDATE student_mess SET mess_id = ? WHERE srn = ?', [mess_id, srn], function(err) {
              if (err) {
                console.error('Error updating assignment:', err);
                return res.status(500).json({
                  success: false,
                  message: 'Error updating assignment'
                });
              }

              res.json({
                success: true,
                message: 'Mess assignment updated successfully'
              });
            });
          } else {
            // Create new assignment
            db.run('INSERT INTO student_mess (srn, mess_id) VALUES (?, ?)', [srn, mess_id], function(err) {
              if (err) {
                console.error('Error creating assignment:', err);
                return res.status(500).json({
                  success: false,
                  message: 'Error creating assignment'
                });
              }

              res.status(201).json({
                success: true,
                message: 'Student assigned to mess successfully'
              });
            });
          }
        });
      });
    });
  }
);

// @route   DELETE /api/mess/assign/:srn
// @desc    Remove student from mess
// @access  Private
router.delete('/assign/:srn', auth, (req, res) => {
  const { srn } = req.params;

  db.run('DELETE FROM student_mess WHERE srn = ?', [srn], function(err) {
    if (err) {
      console.error('Error removing assignment:', err);
      return res.status(500).json({
        success: false,
        message: 'Error removing assignment'
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    res.json({
      success: true,
      message: 'Student removed from mess successfully'
    });
  });
});

// @route   GET /api/mess/bills
// @desc    Get mess bills
// @access  Private
router.get('/bills', auth, (req, res) => {
  const { srn, month, year, status, page = 1, limit = 50 } = req.query;
  
  let query = `
    SELECT 
      mb.id,
      mb.bill_id,
      mb.srn,
      mb.month,
      mb.year,
      mb.amount,
      mb.status,
      mb.created_at,
      s.name,
      s.batch,
      s.course
    FROM mess_bills mb
    JOIN students s ON mb.srn = s.srn
    WHERE 1=1
  `;
  const params = [];

  if (srn) {
    query += ' AND mb.srn = ?';
    params.push(srn);
  }

  if (month) {
    query += ' AND mb.month = ?';
    params.push(month);
  }

  if (year) {
    query += ' AND mb.year = ?';
    params.push(year);
  }

  if (status) {
    query += ' AND mb.status = ?';
    params.push(status);
  }

  query += ' ORDER BY mb.year DESC, mb.month DESC, s.name';
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, bills) => {
    if (err) {
      console.error('Error fetching bills:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching bills'
      });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM mess_bills WHERE 1=1';
    const countParams = params.slice(0, -2);

    db.get(countQuery, countParams, (err, result) => {
      const total = result ? result.total : 0;
      res.json({
        success: true,
        data: {
          bills: bills,
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
});

// @route   POST /api/mess/bills
// @desc    Create mess bill
// @access  Private
router.post('/bills',
  auth,
  [
    body('srn').trim().notEmpty().withMessage('Student SRN is required'),
    body('month').trim().notEmpty().withMessage('Month is required'),
    body('year').isInt({ min: 2020, max: 2030 }).withMessage('Valid year is required'),
    body('amount').isFloat({ min: 0 }).withMessage('Valid amount is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { srn, month, year, amount, status = 'Pending' } = req.body;

    // Check if student exists
    db.get('SELECT * FROM students WHERE srn = ?', [srn], (err, student) => {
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

      // Check if bill already exists
      db.get('SELECT * FROM mess_bills WHERE srn = ? AND month = ? AND year = ?', [srn, month, year], (err, existing) => {
        if (err) {
          console.error('Error checking bill:', err);
          return res.status(500).json({
            success: false,
            message: 'Error checking bill'
          });
        }

        if (existing) {
          return res.status(400).json({
            success: false,
            message: 'Bill already exists for this month'
          });
        }

        // Generate bill ID
        db.get('SELECT COUNT(*) as count FROM mess_bills', (err, result) => {
          const nextNum = (result?.count || 0) + 1;
          const bill_id = `BILL${String(nextNum).padStart(3, '0')}`;

          // Create bill
          const query = 'INSERT INTO mess_bills (bill_id, srn, month, year, amount, status) VALUES (?, ?, ?, ?, ?, ?)';
          
          db.run(query, [bill_id, srn, month, year, amount, status], function(err) {
            if (err) {
              console.error('Error creating bill:', err);
              return res.status(500).json({
                success: false,
                message: 'Error creating bill'
              });
            }

            res.status(201).json({
              success: true,
              message: 'Bill created successfully',
              data: {
                id: this.lastID,
                bill_id,
                srn,
                month,
                year,
                amount,
                status
              }
            });
          });
        });
      });
    });
  }
);

// @route   PUT /api/mess/bills/:id
// @desc    Update mess bill status
// @access  Private
router.put('/bills/:id',
  auth,
  [
    body('status').optional().isIn(['Paid', 'Unpaid', 'Pending']).withMessage('Valid status required'),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Valid amount required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { status, amount } = req.body;
    
    const updates = [];
    const params = [];
    
    if (status) {
      updates.push('status = ?');
      params.push(status);
    }
    if (amount !== undefined) {
      updates.push('amount = ?');
      params.push(amount);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    params.push(id);
    const query = `UPDATE mess_bills SET ${updates.join(', ')} WHERE id = ?`;

    db.run(query, params, function(err) {
      if (err) {
        console.error('Error updating bill:', err);
        return res.status(500).json({
          success: false,
          message: 'Error updating bill'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Bill not found'
        });
      }

      res.json({
        success: true,
        message: 'Bill updated successfully'
      });
    });
  }
);

// @route   GET /api/mess/stats/summary
// @desc    Get mess statistics
// @access  Private
router.get('/stats/summary', auth, (req, res) => {
  const queries = {
    totalBills: 'SELECT COUNT(*) as count FROM mess_bills',
    totalAmount: 'SELECT SUM(amount) as count FROM mess_bills',
    paidBills: `SELECT COUNT(*) as count FROM mess_bills WHERE status = 'Paid'`,
    paidAmount: `SELECT SUM(amount) as count FROM mess_bills WHERE status = 'Paid'`,
    pendingBills: `SELECT COUNT(*) as count FROM mess_bills WHERE status = 'Pending'`,
    pendingAmount: `SELECT SUM(amount) as count FROM mess_bills WHERE status = 'Pending'`,
    byMess: `SELECT m.mess_name, COUNT(sm.srn) as count 
             FROM mess m
             LEFT JOIN student_mess sm ON m.mess_id = sm.mess_id
             GROUP BY m.mess_id, m.mess_name`
  };

  const stats = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.keys(queries).forEach(key => {
    if (key === 'byMess') {
      db.all(queries[key], (err, results) => {
        if (!err) stats[key] = results;
        completed++;
        if (completed === totalQueries) res.json({ success: true, data: stats });
      });
    } else {
      db.get(queries[key], (err, result) => {
        if (!err) stats[key] = result.count || 0;
        completed++;
        if (completed === totalQueries) res.json({ success: true, data: stats });
      });
    }
  });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/students
// @desc    Get all students
// @access  Private
router.get('/', auth, (req, res) => {
  const { search, course, batch, page = 1, limit = 50 } = req.query;
  
  let query = `SELECT 
    s.id,
    s.srn,
    s.name,
    s.batch,
    s.course,
    ra.room_no,
    m.mess_name,
    s.created_at
  FROM students s
  LEFT JOIN room_allocations ra ON s.srn = ra.srn
  LEFT JOIN student_mess sm ON s.srn = sm.srn
  LEFT JOIN mess m ON sm.mess_id = m.mess_id
  WHERE 1=1`;
  const params = [];

  if (search) {
    query += ' AND (s.name LIKE ? OR s.srn LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  if (course) {
    query += ' AND s.course = ?';
    params.push(course);
  }

  if (batch) {
    query += ' AND s.batch = ?';
    params.push(batch);
  }

  query += ' ORDER BY s.name';
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, students) => {
    if (err) {
      console.error('Error fetching students:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching students'
      });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM students WHERE 1=1';
    const countParams = [];
    
    if (search) {
      countQuery += ' AND (name LIKE ? OR srn LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm);
    }
    if (course) {
      countQuery += ' AND course = ?';
      countParams.push(course);
    }
    if (batch) {
      countQuery += ' AND batch = ?';
      countParams.push(batch);
    }

    db.get(countQuery, countParams, (err, result) => {
      if (err) {
        console.error('Error counting students:', err);
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }
      
      const total = result ? result.total : 0;
      res.json({
        success: true,
        data: {
          students: students,
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
});

// @route   GET /api/students/:id
// @desc    Get student by ID or SRN
// @access  Private
router.get('/:id', auth, (req, res) => {
  const { id } = req.params;
  
  // Check if ID is numeric (database ID) or alphanumeric (SRN)
  const isNumeric = /^\d+$/.test(id);
  const field = isNumeric ? 's.id' : 's.srn';
  
  const query = `
    SELECT 
      s.id,
      s.srn,
      s.name,
      s.batch,
      s.course,
      s.created_at,
      ra.room_no,
      ra.allocation_date,
      m.mess_id,
      m.mess_name,
      lg.lg_id,
      lg.g_name as guardian_name,
      lg.relation as guardian_relation,
      lg.address as guardian_address,
      lg.contact_info as guardian_contact
    FROM students s
    LEFT JOIN room_allocations ra ON s.srn = ra.srn
    LEFT JOIN student_mess sm ON s.srn = sm.srn
    LEFT JOIN mess m ON sm.mess_id = m.mess_id
    LEFT JOIN local_guardians lg ON s.srn = lg.srn
    WHERE ${field} = ?
  `;

  db.get(query, [id], (err, student) => {
    if (err) {
      console.error('Error fetching student:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching student details'
      });
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      data: student
    });
  });
});

// @route   POST /api/students
// @desc    Create new student
// @access  Private
router.post('/', 
  auth,
  [
    body('srn').trim().notEmpty().withMessage('SRN is required'),
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('batch').isIn(['2022', '2023', '2024', '2025']).withMessage('Valid batch required'),
    body('course').isIn(['CSE', 'ECE', 'IT', 'Mechanical', 'Civil', 'EEE']).withMessage('Valid course required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { srn, name, batch, course } = req.body;

    // Check if SRN already exists
    db.get('SELECT id FROM students WHERE srn = ?', [srn], (err, existing) => {
      if (err) {
        console.error('Error checking SRN:', err);
        return res.status(500).json({
          success: false,
          message: 'Error checking SRN'
        });
      }

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Student with this SRN already exists'
        });
      }

      // Insert student
      const query = 'INSERT INTO students (srn, name, batch, course) VALUES (?, ?, ?, ?)';
      
      db.run(query, [srn, name, batch, course], function(err) {
        if (err) {
          console.error('Error creating student:', err);
          return res.status(500).json({
            success: false,
            message: 'Error creating student'
          });
        }

        res.status(201).json({
          success: true,
          message: 'Student created successfully',
          data: {
            id: this.lastID,
            srn,
            name,
            batch,
            course
          }
        });
      });
    });
  }
);

// @route   PUT /api/students/:id
// @desc    Update student
// @access  Private
router.put('/:id', 
  auth,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('batch').optional().isIn(['2022', '2023', '2024', '2025']).withMessage('Valid batch required'),
    body('course').optional().isIn(['CSE', 'ECE', 'IT', 'Mechanical', 'Civil', 'EEE']).withMessage('Valid course required')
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
    const { name, batch, course } = req.body;
    
    // Build update query dynamically
    const updates = [];
    const params = [];
    
    if (name) {
      updates.push('name = ?');
      params.push(name);
    }
    if (batch) {
      updates.push('batch = ?');
      params.push(batch);
    }
    if (course) {
      updates.push('course = ?');
      params.push(course);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    params.push(id);
    const query = `UPDATE students SET ${updates.join(', ')} WHERE id = ?`;

    db.run(query, params, function(err) {
      if (err) {
        console.error('Error updating student:', err);
        return res.status(500).json({
          success: false,
          message: 'Error updating student'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      res.json({
        success: true,
        message: 'Student updated successfully'
      });
    });
  }
);

// @route   DELETE /api/students/:id
// @desc    Delete student
// @access  Private
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM students WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting student:', err);
      return res.status(500).json({
        success: false,
        message: 'Error deleting student'
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      message: 'Student deleted successfully'
    });
  });
});

// @route   POST /api/students/:id/guardian
// @desc    Add/Update local guardian
// @access  Private
router.post('/:id/guardian',
  auth,
  [
    body('lg_id').trim().notEmpty().withMessage('Guardian ID is required'),
    body('g_name').trim().notEmpty().withMessage('Guardian name is required'),
    body('relation').optional().trim(),
    body('address').optional().trim(),
    body('contact_info').optional().trim()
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
    const { lg_id, g_name, relation, address, contact_info } = req.body;

    // Get student SRN
    db.get('SELECT srn FROM students WHERE id = ?', [id], (err, student) => {
      if (err) {
        console.error('Error fetching student:', err);
        return res.status(500).json({
          success: false,
          message: 'Error fetching student'
        });
      }

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Check if guardian already exists for this student
      db.get('SELECT id FROM local_guardians WHERE srn = ?', [student.srn], (err, existing) => {
        if (err) {
          console.error('Error checking guardian:', err);
          return res.status(500).json({
            success: false,
            message: 'Error checking guardian'
          });
        }

        if (existing) {
          // Update existing guardian
          const query = `UPDATE local_guardians 
                        SET lg_id = ?, g_name = ?, relation = ?, address = ?, contact_info = ?
                        WHERE srn = ?`;
          
          db.run(query, [lg_id, g_name, relation, address, contact_info, student.srn], function(err) {
            if (err) {
              console.error('Error updating guardian:', err);
              return res.status(500).json({
                success: false,
                message: 'Error updating guardian'
              });
            }

            res.json({
              success: true,
              message: 'Guardian updated successfully'
            });
          });
        } else {
          // Insert new guardian
          const query = `INSERT INTO local_guardians (lg_id, g_name, relation, address, contact_info, srn)
                        VALUES (?, ?, ?, ?, ?, ?)`;
          
          db.run(query, [lg_id, g_name, relation, address, contact_info, student.srn], function(err) {
            if (err) {
              console.error('Error adding guardian:', err);
              return res.status(500).json({
                success: false,
                message: 'Error adding guardian'
              });
            }

            res.status(201).json({
              success: true,
              message: 'Guardian added successfully',
              data: {
                id: this.lastID
              }
            });
          });
        }
      });
    });
  }
);

// @route   GET /api/students/stats/summary
// @desc    Get student statistics
// @access  Private
router.get('/stats/summary', auth, (req, res) => {
  const queries = {
    total: 'SELECT COUNT(*) as count FROM students',
    byBatch: 'SELECT batch, COUNT(*) as count FROM students GROUP BY batch',
    byCourse: 'SELECT course, COUNT(*) as count FROM students GROUP BY course',
    allocated: 'SELECT COUNT(*) as count FROM room_allocations',
    unallocated: `SELECT COUNT(*) as count FROM students s 
                  WHERE NOT EXISTS (SELECT 1 FROM room_allocations ra WHERE ra.srn = s.srn)`
  };

  const stats = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.keys(queries).forEach(key => {
    if (key === 'total' || key === 'allocated' || key === 'unallocated') {
      db.get(queries[key], (err, result) => {
        if (!err) stats[key] = result.count;
        completed++;
        if (completed === totalQueries) {
          res.json({ success: true, data: stats });
        }
      });
    } else {
      db.all(queries[key], (err, results) => {
        if (!err) stats[key] = results;
        completed++;
        if (completed === totalQueries) {
          res.json({ success: true, data: stats });
        }
      });
    }
  });
});

module.exports = router;

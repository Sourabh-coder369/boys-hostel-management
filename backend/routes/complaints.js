const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// @route   GET /api/complaints
// @desc    Get all complaints
// @access  Private
router.get('/', auth, (req, res) => {
  const { status, category, student_id, assigned_to, priority } = req.query;
  
  let query = `
    SELECT c.*, s.student_id as student_code, s.first_name, s.last_name,
           r.room_number, r.block, u.username as assigned_to_name
    FROM complaints c
    JOIN students s ON c.student_id = s.id
    LEFT JOIN rooms r ON c.room_id = r.id
    LEFT JOIN users u ON c.assigned_to = u.id
    WHERE 1=1
  `;
  const params = [];

  // Filter by student if role is Student
  if (req.user.role === 'Student' && req.user.student_id) {
    query += ' AND c.student_id = ?';
    params.push(req.user.student_id);
  }

  // Filter by assigned caretaker if role is Caretaker
  if (req.user.role === 'Caretaker') {
    query += ' AND c.assigned_to = ?';
    params.push(req.user.id);
  }

  if (status) {
    query += ' AND c.status = ?';
    params.push(status);
  }

  if (category) {
    query += ' AND c.category = ?';
    params.push(category);
  }

  if (student_id) {
    query += ' AND c.student_id = ?';
    params.push(student_id);
  }

  if (assigned_to) {
    query += ' AND c.assigned_to = ?';
    params.push(assigned_to);
  }

  if (priority) {
    query += ' AND c.priority = ?';
    params.push(priority);
  }

  query += ' ORDER BY c.reported_date DESC';

  db.all(query, params, (err, complaints) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching complaints'
      });
    }

    res.json({
      success: true,
      data: complaints
    });
  });
});

// @route   GET /api/complaints/:id
// @desc    Get complaint by ID with attachments
// @access  Private
router.get('/:id', auth, (req, res) => {
  db.get(
    `SELECT c.*, s.student_id as student_code, s.first_name, s.last_name, s.phone,
            r.room_number, r.block, u.username as assigned_to_name
     FROM complaints c
     JOIN students s ON c.student_id = s.id
     LEFT JOIN rooms r ON c.room_id = r.id
     LEFT JOIN users u ON c.assigned_to = u.id
     WHERE c.id = ?`,
    [req.params.id],
    (err, complaint) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }

      if (!complaint) {
        return res.status(404).json({
          success: false,
          message: 'Complaint not found'
        });
      }

      // Get attachments
      db.all(
        'SELECT * FROM complaint_attachments WHERE complaint_id = ?',
        [req.params.id],
        (err, attachments) => {
          res.json({
            success: true,
            data: {
              ...complaint,
              attachments: attachments || []
            }
          });
        }
      );
    }
  );
});

// @route   POST /api/complaints
// @desc    Create new complaint
// @access  Private (Student, Admin)
router.post('/',
  auth,
  upload.array('attachments', 5),
  [
    body('category').isIn(['Electrical', 'Plumbing', 'Furniture', 'Cleaning', 'AC', 'Other'])
      .withMessage('Invalid category'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Urgent']).withMessage('Invalid priority')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { student_id, room_id, category, title, description, priority } = req.body;

    // If user is student, use their student_id
    const finalStudentId = req.user.role === 'Student' ? req.user.student_id : student_id;

    if (!finalStudentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required'
      });
    }

    // Generate complaint number
    const complaintNumber = `CMP${Date.now()}${Math.floor(Math.random() * 1000)}`;

    db.run(
      `INSERT INTO complaints (
        complaint_number, student_id, room_id, category, title, description, priority
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [complaintNumber, finalStudentId, room_id, category, title, description, priority || 'Medium'],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error creating complaint'
          });
        }

        const complaintId = this.lastID;

        // Save attachments if any
        if (req.files && req.files.length > 0) {
          const stmt = db.prepare(
            'INSERT INTO complaint_attachments (complaint_id, file_url, file_type, uploaded_by) VALUES (?, ?, ?, ?)'
          );

          req.files.forEach(file => {
            const fileUrl = `/uploads/complaints/${file.filename}`;
            stmt.run([complaintId, fileUrl, file.mimetype, req.user.id]);
          });

          stmt.finalize();
        }

        res.status(201).json({
          success: true,
          message: 'Complaint submitted successfully',
          data: {
            id: complaintId,
            complaint_number: complaintNumber
          }
        });
      }
    );
  }
);

// @route   PUT /api/complaints/:id/assign
// @desc    Assign complaint to caretaker
// @access  Private (Admin)
router.put('/:id/assign',
  auth,
  authorize('Admin'),
  [
    body('assigned_to').isInt().withMessage('Caretaker ID is required')
  ],
  (req, res) => {
    const { assigned_to } = req.body;

    db.run(
      `UPDATE complaints SET
        assigned_to = ?,
        status = 'Assigned',
        assigned_date = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [assigned_to, req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error assigning complaint'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: 'Complaint not found'
          });
        }

        // Create notification for caretaker
        db.run(
          `INSERT INTO notifications (user_id, title, message, type, reference_id, reference_type)
           VALUES (?, 'New Complaint Assigned', 'A new complaint has been assigned to you', 'Info', ?, 'complaint')`,
          [assigned_to, req.params.id]
        );

        res.json({
          success: true,
          message: 'Complaint assigned successfully'
        });
      }
    );
  }
);

// @route   PUT /api/complaints/:id/status
// @desc    Update complaint status
// @access  Private (Admin, Caretaker)
router.put('/:id/status',
  auth,
  authorize('Admin', 'Caretaker'),
  [
    body('status').isIn(['Open', 'Assigned', 'InProgress', 'Resolved', 'Closed', 'Rejected'])
      .withMessage('Invalid status')
  ],
  (req, res) => {
    const { status, resolution_notes } = req.body;

    let updateQuery = 'UPDATE complaints SET status = ?, updated_at = CURRENT_TIMESTAMP';
    const params = [status];

    if (status === 'InProgress') {
      // No additional field
    } else if (status === 'Resolved') {
      updateQuery += ', resolved_date = CURRENT_TIMESTAMP, resolution_notes = ?';
      params.push(resolution_notes);
    } else if (status === 'Closed') {
      updateQuery += ', closed_date = CURRENT_TIMESTAMP, resolution_notes = ?';
      params.push(resolution_notes);
    }

    updateQuery += ' WHERE id = ?';
    params.push(req.params.id);

    db.run(updateQuery, params, function(err) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error updating complaint status'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Complaint not found'
        });
      }

      res.json({
        success: true,
        message: 'Complaint status updated successfully'
      });
    });
  }
);

// @route   GET /api/complaints/stats/summary
// @desc    Get complaints statistics
// @access  Private (Admin, Caretaker)
router.get('/stats/summary', auth, authorize('Admin', 'Caretaker'), (req, res) => {
  const query = `
    SELECT 
      COUNT(*) as total_complaints,
      COUNT(CASE WHEN status = 'Open' THEN 1 END) as open_complaints,
      COUNT(CASE WHEN status = 'Assigned' THEN 1 END) as assigned_complaints,
      COUNT(CASE WHEN status = 'InProgress' THEN 1 END) as in_progress_complaints,
      COUNT(CASE WHEN status = 'Resolved' THEN 1 END) as resolved_complaints,
      COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_complaints,
      COUNT(CASE WHEN priority = 'Urgent' THEN 1 END) as urgent_complaints
    FROM complaints
    WHERE reported_date >= date('now', '-30 days')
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

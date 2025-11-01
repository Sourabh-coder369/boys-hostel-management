const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

// @route   GET /api/students
// @desc    Get all students
// @access  Private
router.get('/', auth, (req, res) => {
  const { search, course, year, is_active, status, room_id, page = 1, limit = 50 } = req.query;
  
  let query = `SELECT 
    s.*,
    s.first_name || ' ' || s.last_name as full_name,
    s.student_id as enrollment_number,
    NULL as room_number,
    NULL as bed_number,
    CASE WHEN s.is_active = 1 THEN 'Active' ELSE 'Inactive' END as status
  FROM students s WHERE 1=1`;
  const params = [];

  if (search) {
    query += ' AND (s.first_name LIKE ? OR s.last_name LIKE ? OR s.student_id LIKE ? OR s.roll_no LIKE ?)';
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (course) {
    query += ' AND s.course = ?';
    params.push(course);
  }

  if (year) {
    query += ' AND s.year = ?';
    params.push(year);
  }

  if (status) {
    // Map status to is_active
    const isActive = status.toLowerCase() === 'active' ? 1 : 0;
    query += ' AND s.is_active = ?';
    params.push(isActive);
  }

  if (room_id) {
    query += ' AND s.room_id = ?';
    params.push(room_id);
  }

  if (is_active !== undefined) {
    query += ' AND s.is_active = ?';
    params.push(is_active === 'true' ? 1 : 0);
  }

  query += ' ORDER BY s.first_name, s.last_name';
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, students) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching students'
      });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM students WHERE 1=1';
    const countParams = params.slice(0, -2); // Remove limit and offset

    db.get(countQuery, countParams, (err, result) => {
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
// @desc    Get student by ID
// @access  Private
router.get('/:id', auth, (req, res) => {
  const query = `
    SELECT 
      s.*,
      s.first_name || ' ' || s.last_name as full_name,
      s.student_id as enrollment_number,
      NULL as room_number,
      NULL as bed_number,
      CASE WHEN s.is_active = 1 THEN 'Active' ELSE 'Inactive' END as status
    FROM students s 
    WHERE s.id = ?
  `;
  
  db.get(query, [req.params.id], (err, student) => {
    if (err) {
      console.error('Error fetching student details:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get room allocation
    db.get(
      `SELECT ba.*, r.room_number, r.block, r.floor 
       FROM bed_allocations ba 
       JOIN rooms r ON ba.room_id = r.id 
       WHERE ba.student_id = ? AND ba.is_active = 1`,
      [req.params.id],
      (err, allocation) => {
        res.json({
          success: true,
          data: {
            ...student,
            room_allocation: allocation || null
          }
        });
      }
    );
  });
});

// @route   POST /api/students
// @desc    Create new student
// @access  Private (Admin, Accountant)
router.post('/',
  auth,
  authorize('Admin', 'Accountant'),
  upload.single('photo'),
  [
    body('student_id').trim().notEmpty().withMessage('Student ID is required'),
    body('roll_no').trim().notEmpty().withMessage('Roll number is required'),
    body('first_name').trim().notEmpty().withMessage('First name is required'),
    body('last_name').trim().notEmpty().withMessage('Last name is required'),
    body('email').optional().isEmail().withMessage('Invalid email'),
    body('phone').optional().isMobilePhone().withMessage('Invalid phone number')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const {
      student_id, roll_no, first_name, last_name, date_of_birth, gender,
      blood_group, phone, email, address, city, state, pincode,
      course, year, department, admission_date,
      guardian_name, guardian_phone, guardian_relation,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    } = req.body;

    try {
      // Generate QR code
      const qrData = JSON.stringify({ student_id, name: `${first_name} ${last_name}` });
      const qrFileName = `qr_${student_id}_${Date.now()}.png`;
      const qrPath = path.join(__dirname, '../uploads/students', qrFileName);
      await QRCode.toFile(qrPath, qrData);

      const photo_url = req.file ? `/uploads/students/${req.file.filename}` : null;
      const qr_code = `/uploads/students/${qrFileName}`;

      db.run(
        `INSERT INTO students (
          student_id, roll_no, first_name, last_name, date_of_birth, gender,
          blood_group, phone, email, photo_url, qr_code, address, city, state, pincode,
          course, year, department, admission_date,
          guardian_name, guardian_phone, guardian_relation,
          emergency_contact_name, emergency_contact_phone, emergency_contact_relation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          student_id, roll_no, first_name, last_name, date_of_birth, gender,
          blood_group, phone, email, photo_url, qr_code, address, city, state, pincode,
          course, year, department, admission_date,
          guardian_name, guardian_phone, guardian_relation,
          emergency_contact_name, emergency_contact_phone, emergency_contact_relation
        ],
        function(err) {
          if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
              return res.status(400).json({
                success: false,
                message: 'Student ID or Roll Number already exists'
              });
            }
            return res.status(500).json({
              success: false,
              message: 'Error creating student'
            });
          }

          res.status(201).json({
            success: true,
            message: 'Student created successfully',
            data: { id: this.lastID }
          });
        }
      );
    } catch (error) {
      console.error('Error creating student:', error);
      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

// @route   PUT /api/students/:id
// @desc    Update student
// @access  Private (Admin, Accountant)
router.put('/:id',
  auth,
  authorize('Admin', 'Accountant'),
  upload.single('photo'),
  async (req, res) => {
    const {
      student_id, roll_no, first_name, last_name, date_of_birth, gender,
      blood_group, phone, email, address, city, state, pincode,
      course, year, department, admission_date,
      guardian_name, guardian_phone, guardian_relation,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation
    } = req.body;

    try {
      // Get current student data
      db.get('SELECT * FROM students WHERE id = ?', [req.params.id], async (err, student) => {
        if (err || !student) {
          return res.status(404).json({
            success: false,
            message: 'Student not found'
          });
        }

        let photo_url = student.photo_url;
        
        // If new photo uploaded, delete old and use new
        if (req.file) {
          if (student.photo_url) {
            const oldPhotoPath = path.join(__dirname, '..', student.photo_url);
            if (fs.existsSync(oldPhotoPath)) {
              fs.unlinkSync(oldPhotoPath);
            }
          }
          photo_url = `/uploads/students/${req.file.filename}`;
        }

        db.run(
          `UPDATE students SET
            student_id = ?, roll_no = ?, first_name = ?, last_name = ?,
            date_of_birth = ?, gender = ?, blood_group = ?, phone = ?, email = ?,
            photo_url = ?, address = ?, city = ?, state = ?, pincode = ?,
            course = ?, year = ?, department = ?, admission_date = ?,
            guardian_name = ?, guardian_phone = ?, guardian_relation = ?,
            emergency_contact_name = ?, emergency_contact_phone = ?, emergency_contact_relation = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
          [
            student_id || student.student_id,
            roll_no || student.roll_no,
            first_name || student.first_name,
            last_name || student.last_name,
            date_of_birth || student.date_of_birth,
            gender || student.gender,
            blood_group || student.blood_group,
            phone || student.phone,
            email || student.email,
            photo_url,
            address || student.address,
            city || student.city,
            state || student.state,
            pincode || student.pincode,
            course || student.course,
            year || student.year,
            department || student.department,
            admission_date || student.admission_date,
            guardian_name || student.guardian_name,
            guardian_phone || student.guardian_phone,
            guardian_relation || student.guardian_relation,
            emergency_contact_name || student.emergency_contact_name,
            emergency_contact_phone || student.emergency_contact_phone,
            emergency_contact_relation || student.emergency_contact_relation,
            req.params.id
          ],
          (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error updating student'
              });
            }

            res.json({
              success: true,
              message: 'Student updated successfully'
            });
          }
        );
      });
    } catch (error) {
      console.error('Error updating student:', error);
      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

// @route   DELETE /api/students/:id
// @desc    Delete/deactivate student
// @access  Private (Admin)
router.delete('/:id', auth, authorize('Admin'), (req, res) => {
  db.run(
    'UPDATE students SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [req.params.id],
    function(err) {
      if (err) {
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
        message: 'Student deactivated successfully'
      });
    }
  );
});

module.exports = router;

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public (should be restricted to admin in production)
router.post('/register',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['Admin', 'Accountant', 'Caretaker', 'Student', 'Gatekeeper', 'Parent', 'MessStaff'])
      .withMessage('Invalid role')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { username, email, password, role, student_id } = req.body;

    try {
      // Check if user exists
      db.get('SELECT id FROM users WHERE email = ? OR username = ?', [email, username], async (err, user) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Server error'
          });
        }

        if (user) {
          return res.status(400).json({
            success: false,
            message: 'User already exists with this email or username'
          });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert user
        db.run(
          `INSERT INTO users (username, email, password, role, student_id) VALUES (?, ?, ?, ?, ?)`,
          [username, email, hashedPassword, role, student_id || null],
          function(err) {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error creating user'
              });
            }

            // Generate JWT token
            const token = jwt.sign(
              { id: this.lastID, role: role },
              process.env.JWT_SECRET,
              { expiresIn: process.env.JWT_EXPIRE || '7d' }
            );

            res.status(201).json({
              success: true,
              message: 'User registered successfully',
              data: {
                id: this.lastID,
                username,
                email,
                role,
                token
              }
            });
          }
        );
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').exists().withMessage('Password is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    try {
      // Check if user exists
      db.get(
        'SELECT * FROM users WHERE email = ?',
        [email],
        async (err, user) => {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Server error'
            });
          }

          if (!user) {
            return res.status(401).json({
              success: false,
              message: 'Invalid credentials'
            });
          }

          // Verify password
          const isMatch = await bcrypt.compare(password, user.password);

          if (!isMatch) {
            return res.status(401).json({
              success: false,
              message: 'Invalid credentials'
            });
          }

          // Generate JWT token
          const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '7d' }
          );

          // Last login tracking removed (no updated_at column in simplified schema)

          res.json({
            success: true,
            message: 'Login successful',
            data: {
              id: user.id,
              username: user.username,
              email: user.email,
              role: user.role,
              student_id: user.student_id,
              token
            }
          });
        }
      );
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, (req, res) => {
  db.get(
    'SELECT id, username, email, role, student_id, is_active FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }

      res.json({
        success: true,
        data: user
      });
    }
  );
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password',
  auth,
  [
    body('currentPassword').exists().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    try {
      // Get user with password
      db.get('SELECT * FROM users WHERE id = ?', [req.user.id], async (err, user) => {
        if (err || !user) {
          return res.status(500).json({
            success: false,
            message: 'Server error'
          });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);

        if (!isMatch) {
          return res.status(401).json({
            success: false,
            message: 'Current password is incorrect'
          });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Update password
        db.run(
          'UPDATE users SET password = ? WHERE id = ?',
          [hashedPassword, req.user.id],
          (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error updating password'
              });
            }

            res.json({
              success: true,
              message: 'Password changed successfully'
            });
          }
        );
      });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  }
);

module.exports = router;

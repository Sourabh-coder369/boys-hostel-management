const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/settings
// @desc    Get all settings
// @access  Private (Admin, Accountant)
router.get('/', auth, authorize('Admin', 'Accountant'), (req, res) => {
  db.all(
    'SELECT * FROM settings ORDER BY setting_key',
    [],
    (err, settings) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error fetching settings'
        });
      }

      res.json({
        success: true,
        data: settings
      });
    }
  );
});

// @route   GET /api/settings/:key
// @desc    Get setting by key
// @access  Private
router.get('/:key', auth, (req, res) => {
  db.get(
    'SELECT * FROM settings WHERE setting_key = ?',
    [req.params.key],
    (err, setting) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }

      if (!setting) {
        return res.status(404).json({
          success: false,
          message: 'Setting not found'
        });
      }

      res.json({
        success: true,
        data: setting
      });
    }
  );
});

// @route   PUT /api/settings/:key
// @desc    Update setting
// @access  Private (Admin)
router.put('/:key',
  auth,
  authorize('Admin'),
  [
    body('setting_value').notEmpty().withMessage('Setting value is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { setting_value, description } = req.body;

    db.run(
      `UPDATE settings SET
        setting_value = ?,
        description = COALESCE(?, description),
        updated_by = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE setting_key = ?`,
      [setting_value, description, req.user.id, req.params.key],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error updating setting'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: 'Setting not found'
          });
        }

        res.json({
          success: true,
          message: 'Setting updated successfully'
        });
      }
    );
  }
);

// @route   POST /api/settings
// @desc    Create new setting
// @access  Private (Admin)
router.post('/',
  auth,
  authorize('Admin'),
  [
    body('setting_key').trim().notEmpty().withMessage('Setting key is required'),
    body('setting_value').notEmpty().withMessage('Setting value is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { setting_key, setting_value, description } = req.body;

    db.run(
      'INSERT INTO settings (setting_key, setting_value, description, updated_by) VALUES (?, ?, ?, ?)',
      [setting_key, setting_value, description, req.user.id],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({
              success: false,
              message: 'Setting key already exists'
            });
          }
          return res.status(500).json({
            success: false,
            message: 'Error creating setting'
          });
        }

        res.status(201).json({
          success: true,
          message: 'Setting created successfully',
          data: { id: this.lastID }
        });
      }
    );
  }
);

// @route   DELETE /api/settings/:key
// @desc    Delete setting
// @access  Private (Admin)
router.delete('/:key', auth, authorize('Admin'), (req, res) => {
  db.run(
    'DELETE FROM settings WHERE setting_key = ?',
    [req.params.key],
    function(err) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error deleting setting'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Setting not found'
        });
      }

      res.json({
        success: true,
        message: 'Setting deleted successfully'
      });
    }
  );
});

module.exports = router;

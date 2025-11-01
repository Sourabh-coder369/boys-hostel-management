const express = require('express');
const router = express.Router();
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/notifications
// @desc    Get user's notifications
// @access  Private
router.get('/', auth, (req, res) => {
  const { is_read } = req.query;
  
  let query = 'SELECT * FROM notifications WHERE user_id = ?';
  const params = [req.user.id];

  if (is_read !== undefined) {
    query += ' AND is_read = ?';
    params.push(is_read === 'true' ? 1 : 0);
  }

  query += ' ORDER BY created_at DESC LIMIT 50';

  db.all(query, params, (err, notifications) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching notifications'
      });
    }

    res.json({
      success: true,
      data: notifications
    });
  });
});

// @route   GET /api/notifications/unread-count
// @desc    Get unread notification count
// @access  Private
router.get('/unread-count', auth, (req, res) => {
  db.get(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
    [req.user.id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error fetching count'
        });
      }

      res.json({
        success: true,
        data: { unread_count: result.count }
      });
    }
  );
});

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read', auth, (req, res) => {
  db.run(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error updating notification'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      res.json({
        success: true,
        message: 'Notification marked as read'
      });
    }
  );
});

// @route   PUT /api/notifications/mark-all-read
// @desc    Mark all notifications as read
// @access  Private
router.put('/mark-all-read', auth, (req, res) => {
  db.run(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
    [req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error updating notifications'
        });
      }

      res.json({
        success: true,
        message: `${this.changes} notifications marked as read`
      });
    }
  );
});

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  Private
router.delete('/:id', auth, (req, res) => {
  db.run(
    'DELETE FROM notifications WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error deleting notification'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      res.json({
        success: true,
        message: 'Notification deleted'
      });
    }
  );
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth } = require('../middleware/auth');

// @route   GET /api/rooms
// @desc    Get all rooms
// @access  Private
router.get('/', auth, (req, res) => {
  const { search, status, page = 1, limit = 50 } = req.query;
  
  let query = `SELECT 
    r.id,
    r.room_no,
    r.capacity,
    r.occupied,
    r.created_at,
    CASE 
      WHEN r.occupied >= r.capacity THEN 'Full'
      WHEN r.occupied > 0 THEN 'Partial'
      ELSE 'Empty'
    END as status
  FROM rooms r WHERE 1=1`;
  const params = [];

  if (search) {
    query += ' AND r.room_no LIKE ?';
    params.push(`%${search}%`);
  }

  if (status) {
    if (status === 'Full') {
      query += ' AND r.occupied >= r.capacity';
    } else if (status === 'Partial') {
      query += ' AND r.occupied > 0 AND r.occupied < r.capacity';
    } else if (status === 'Empty') {
      query += ' AND r.occupied = 0';
    }
  }

  query += ' ORDER BY r.room_no';
  
  const offset = (page - 1) * limit;
  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  db.all(query, params, (err, rooms) => {
    if (err) {
      console.error('Error fetching rooms:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching rooms'
      });
    }

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM rooms WHERE 1=1';
    const countParams = [];
    
    if (search) {
      countQuery += ' AND room_no LIKE ?';
      countParams.push(`%${search}%`);
    }

    db.get(countQuery, countParams, (err, result) => {
      const total = result ? result.total : 0;
      res.json({
        success: true,
        data: {
          rooms: rooms,
          total: total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
});

// @route   GET /api/rooms/:id
// @desc    Get room by ID or room number
// @access  Private
router.get('/:id', auth, (req, res) => {
  const { id } = req.params;
  
  // Check if ID is numeric (database ID) or alphanumeric (room_no)
  const isNumeric = /^\d+$/.test(id);
  const field = isNumeric ? 'r.id' : 'r.room_no';
  
  const query = `
    SELECT 
      r.id,
      r.room_no,
      r.capacity,
      r.occupied,
      r.created_at,
      CASE 
        WHEN r.occupied >= r.capacity THEN 'Full'
        WHEN r.occupied > 0 THEN 'Partial'
        ELSE 'Empty'
      END as status
    FROM rooms r
    WHERE ${field} = ?
  `;

  db.get(query, [id], (err, room) => {
    if (err) {
      console.error('Error fetching room:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching room details'
      });
    }

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Get allocated students
    const allocQuery = `
      SELECT 
        ra.id,
        ra.allocation_id,
        ra.srn,
        ra.allocation_date,
        s.name,
        s.batch,
        s.course
      FROM room_allocations ra
      JOIN students s ON ra.srn = s.srn
      WHERE ra.room_no = ?
      ORDER BY s.name
    `;

    db.all(allocQuery, [room.room_no], (err, allocations) => {
      if (err) {
        console.error('Error fetching allocations:', err);
      }

      room.allocations = allocations || [];
      
      res.json({
        success: true,
        data: room
      });
    });
  });
});

// @route   POST /api/rooms
// @desc    Create new room
// @access  Private
router.post('/', 
  auth,
  [
    body('room_no').trim().notEmpty().withMessage('Room number is required'),
    body('capacity').isInt({ min: 1, max: 4 }).withMessage('Capacity must be between 1 and 4')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { room_no, capacity } = req.body;

    // Check if room number already exists
    db.get('SELECT id FROM rooms WHERE room_no = ?', [room_no], (err, existing) => {
      if (err) {
        console.error('Error checking room:', err);
        return res.status(500).json({
          success: false,
          message: 'Error checking room number'
        });
      }

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Room with this number already exists'
        });
      }

      // Insert room
      const query = 'INSERT INTO rooms (room_no, capacity, occupied) VALUES (?, ?, 0)';
      
      db.run(query, [room_no, capacity], function(err) {
        if (err) {
          console.error('Error creating room:', err);
          return res.status(500).json({
            success: false,
            message: 'Error creating room'
          });
        }

        res.status(201).json({
          success: true,
          message: 'Room created successfully',
          data: {
            id: this.lastID,
            room_no,
            capacity,
            occupied: 0
          }
        });
      });
    });
  }
);

// @route   PUT /api/rooms/:id
// @desc    Update room
// @access  Private
router.put('/:id', 
  auth,
  [
    body('capacity').optional().isInt({ min: 1, max: 4 }).withMessage('Capacity must be between 1 and 4')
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
    const { capacity } = req.body;
    
    if (!capacity) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    // Check current occupied count
    db.get('SELECT occupied FROM rooms WHERE id = ?', [id], (err, room) => {
      if (err) {
        console.error('Error fetching room:', err);
        return res.status(500).json({
          success: false,
          message: 'Error fetching room'
        });
      }

      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found'
        });
      }

      if (capacity < room.occupied) {
        return res.status(400).json({
          success: false,
          message: `Cannot set capacity to ${capacity}. Room currently has ${room.occupied} students allocated.`
        });
      }

      const query = 'UPDATE rooms SET capacity = ? WHERE id = ?';

      db.run(query, [capacity, id], function(err) {
        if (err) {
          console.error('Error updating room:', err);
          return res.status(500).json({
            success: false,
            message: 'Error updating room'
          });
        }

        res.json({
          success: true,
          message: 'Room updated successfully'
        });
      });
    });
  }
);

// @route   DELETE /api/rooms/:id
// @desc    Delete room
// @access  Private
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;

  // Check if room has allocations
  db.get('SELECT COUNT(*) as count FROM room_allocations WHERE room_no = (SELECT room_no FROM rooms WHERE id = ?)', [id], (err, result) => {
    if (err) {
      console.error('Error checking allocations:', err);
      return res.status(500).json({
        success: false,
        message: 'Error checking room allocations'
      });
    }

    if (result.count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room with active allocations'
      });
    }

    db.run('DELETE FROM rooms WHERE id = ?', [id], function(err) {
      if (err) {
        console.error('Error deleting room:', err);
        return res.status(500).json({
          success: false,
          message: 'Error deleting room'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Room not found'
        });
      }

      res.json({
        success: true,
        message: 'Room deleted successfully'
      });
    });
  });
});

// @route   POST /api/rooms/:id/allocate
// @desc    Allocate student to room
// @access  Private
router.post('/:id/allocate',
  auth,
  [
    body('srn').trim().notEmpty().withMessage('Student SRN is required')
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
    const { srn } = req.body;

    // Get room details
    db.get('SELECT * FROM rooms WHERE id = ?', [id], (err, room) => {
      if (err) {
        console.error('Error fetching room:', err);
        return res.status(500).json({
          success: false,
          message: 'Error fetching room'
        });
      }

      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Room not found'
        });
      }

      if (room.occupied >= room.capacity) {
        return res.status(400).json({
          success: false,
          message: 'Room is full'
        });
      }

      // Check if student exists
      db.get('SELECT * FROM students WHERE srn = ?', [srn], (err, student) => {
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

        // Check if student already has allocation
        db.get('SELECT * FROM room_allocations WHERE srn = ?', [srn], (err, existing) => {
          if (err) {
            console.error('Error checking allocation:', err);
            return res.status(500).json({
              success: false,
              message: 'Error checking allocation'
            });
          }

          if (existing) {
            return res.status(400).json({
              success: false,
              message: 'Student already has a room allocation'
            });
          }

          // Generate allocation ID
          db.get('SELECT COUNT(*) as count FROM room_allocations', (err, result) => {
            const nextNum = (result?.count || 0) + 1;
            const allocation_id = `RA${String(nextNum).padStart(3, '0')}`;

            // Create allocation
            const allocQuery = 'INSERT INTO room_allocations (allocation_id, srn, room_no) VALUES (?, ?, ?)';
            
            db.run(allocQuery, [allocation_id, srn, room.room_no], function(err) {
              if (err) {
                console.error('Error creating allocation:', err);
                return res.status(500).json({
                  success: false,
                  message: 'Error creating allocation'
                });
              }

              // Update room occupied count
              db.run('UPDATE rooms SET occupied = occupied + 1 WHERE id = ?', [id], (err) => {
                if (err) {
                  console.error('Error updating room count:', err);
                }

                res.status(201).json({
                  success: true,
                  message: 'Student allocated to room successfully',
                  data: {
                    allocation_id,
                    srn,
                    room_no: room.room_no
                  }
                });
              });
            });
          });
        });
      });
    });
  }
);

// @route   DELETE /api/rooms/:id/allocate/:srn
// @desc    Deallocate student from room
// @access  Private
router.delete('/:id/allocate/:srn', auth, (req, res) => {
  const { id, srn } = req.params;

  // Get room details
  db.get('SELECT * FROM rooms WHERE id = ?', [id], (err, room) => {
    if (err) {
      console.error('Error fetching room:', err);
      return res.status(500).json({
        success: false,
        message: 'Error fetching room'
      });
    }

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Delete allocation
    db.run('DELETE FROM room_allocations WHERE srn = ? AND room_no = ?', [srn, room.room_no], function(err) {
      if (err) {
        console.error('Error deleting allocation:', err);
        return res.status(500).json({
          success: false,
          message: 'Error deleting allocation'
        });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          message: 'Allocation not found'
        });
      }

      // Update room occupied count
      db.run('UPDATE rooms SET occupied = occupied - 1 WHERE id = ?', [id], (err) => {
        if (err) {
          console.error('Error updating room count:', err);
        }

        res.json({
          success: true,
          message: 'Student deallocated from room successfully'
        });
      });
    });
  });
});

// @route   GET /api/rooms/stats/summary
// @desc    Get room statistics
// @access  Private
router.get('/stats/summary', auth, (req, res) => {
  const queries = {
    total: 'SELECT COUNT(*) as count FROM rooms',
    totalCapacity: 'SELECT SUM(capacity) as count FROM rooms',
    totalOccupied: 'SELECT SUM(occupied) as count FROM rooms',
    full: 'SELECT COUNT(*) as count FROM rooms WHERE occupied >= capacity',
    empty: 'SELECT COUNT(*) as count FROM rooms WHERE occupied = 0',
    partial: 'SELECT COUNT(*) as count FROM rooms WHERE occupied > 0 AND occupied < capacity'
  };

  const stats = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.keys(queries).forEach(key => {
    db.get(queries[key], (err, result) => {
      if (!err) stats[key] = result.count || 0;
      completed++;
      if (completed === totalQueries) {
        stats.available = stats.totalCapacity - stats.totalOccupied;
        stats.occupancyRate = stats.totalCapacity > 0 
          ? Math.round((stats.totalOccupied / stats.totalCapacity) * 100) 
          : 0;
        res.json({ success: true, data: stats });
      }
    });
  });
});

module.exports = router;

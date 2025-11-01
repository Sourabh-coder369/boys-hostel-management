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
    body('capacity').isInt({ min: 1, max: 10 }).withMessage('Capacity must be between 1 and 10')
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

// @route   POST /api/rooms/:room_no/allocate
// @desc    Allocate a student to a room
// @access  Private
router.post('/:room_no/allocate', [
  auth,
  body('srn').notEmpty().withMessage('Student SRN is required')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }

  const { room_no } = req.params;
  const { srn } = req.body;

  // Check if room exists and has available space
  db.get(
    'SELECT id, room_no, capacity, occupied FROM rooms WHERE room_no = ?',
    [room_no],
    (err, room) => {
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
      db.get('SELECT srn, name FROM students WHERE srn = ?', [srn], (err, student) => {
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

        // Check if student already has a room
        db.get(
          'SELECT id FROM room_allocations WHERE srn = ?',
          [srn],
          (err, existingAllocation) => {
            if (err) {
              console.error('Error checking allocation:', err);
              return res.status(500).json({
                success: false,
                message: 'Error checking allocation'
              });
            }

            if (existingAllocation) {
              return res.status(400).json({
                success: false,
                message: 'Student is already allocated to a room'
              });
            }

            // Get the next allocation ID
            db.get(
              'SELECT MAX(CAST(SUBSTR(allocation_id, 4) AS INTEGER)) as max_id FROM room_allocations',
              [],
              (err, result) => {
                if (err) {
                  console.error('Error getting max allocation ID:', err);
                  return res.status(500).json({
                    success: false,
                    message: 'Error creating allocation'
                  });
                }

                const nextIdNumber = (result.max_id || 0) + 1;
                const allocationId = 'ALL' + String(nextIdNumber).padStart(4, '0');

                // Create allocation
                db.run(
                  'INSERT INTO room_allocations (allocation_id, room_no, srn, allocation_date) VALUES (?, ?, ?, date("now"))',
                  [allocationId, room_no, srn],
                  function(err) {
                    if (err) {
                      console.error('Error creating allocation:', err);
                      return res.status(500).json({
                        success: false,
                        message: 'Error creating allocation'
                      });
                    }

                    // Update room occupied count
                    db.run(
                      'UPDATE rooms SET occupied = occupied + 1 WHERE room_no = ?',
                      [room_no],
                      (err) => {
                        if (err) {
                          console.error('Error updating room:', err);
                          // Rollback allocation
                          db.run('DELETE FROM room_allocations WHERE allocation_id = ?', [allocationId]);
                          return res.status(500).json({
                            success: false,
                            message: 'Error updating room'
                          });
                        }

                        res.json({
                          success: true,
                          message: 'Room allocated successfully',
                          data: {
                            allocation_id: allocationId,
                            room_no,
                            srn,
                            student_name: student.name
                          }
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      });
    }
  );
});

// @route   DELETE /api/rooms/:room_no/allocate/:srn
// @desc    Deallocate a student from a room
// @access  Private
router.delete('/:room_no/allocate/:srn', auth, (req, res) => {
  const { room_no, srn } = req.params;

  // Check if allocation exists
  db.get(
    'SELECT id FROM room_allocations WHERE room_no = ? AND srn = ?',
    [room_no, srn],
    (err, allocation) => {
      if (err) {
        console.error('Error fetching allocation:', err);
        return res.status(500).json({
          success: false,
          message: 'Error fetching allocation'
        });
      }

      if (!allocation) {
        return res.status(404).json({
          success: false,
          message: 'Allocation not found'
        });
      }

      // Delete allocation
      db.run(
        'DELETE FROM room_allocations WHERE room_no = ? AND srn = ?',
        [room_no, srn],
        function(err) {
          if (err) {
            console.error('Error deleting allocation:', err);
            return res.status(500).json({
              success: false,
              message: 'Error deleting allocation'
            });
          }

          // Update room occupied count
          db.run(
            'UPDATE rooms SET occupied = occupied - 1 WHERE room_no = ?',
            [room_no],
            (err) => {
              if (err) {
                console.error('Error updating room:', err);
                return res.status(500).json({
                  success: false,
                  message: 'Error updating room'
                });
              }

              res.json({
                success: true,
                message: 'Room deallocated successfully'
              });
            }
          );
        }
      );
    }
  );
});

module.exports = router;

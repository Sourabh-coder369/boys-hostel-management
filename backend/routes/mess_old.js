const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/mess/attendance
// @desc    Get mess attendance records
// @access  Private
router.get('/attendance', auth, (req, res) => {
  const { date, student_id, start_date, end_date } = req.query;
  
  let query = `
    SELECT ma.*, s.student_id as student_code, s.first_name, s.last_name, s.roll_no
    FROM mess_attendance ma
    JOIN students s ON ma.student_id = s.id
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    query += ' AND ma.date = ?';
    params.push(date);
  }

  if (student_id) {
    query += ' AND ma.student_id = ?';
    params.push(student_id);
  }

  if (start_date && end_date) {
    query += ' AND ma.date BETWEEN ? AND ?';
    params.push(start_date, end_date);
  }

  query += ' ORDER BY ma.date DESC, s.first_name';

  db.all(query, params, (err, records) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching mess attendance'
      });
    }

    res.json({
      success: true,
      data: records
    });
  });
});

// @route   GET /api/mess/attendance/today
// @desc    Get today's mess attendance
// @access  Private
router.get('/attendance/today', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  const query = `
    SELECT 
      s.id, s.student_id, s.roll_no, s.first_name, s.last_name,
      ma.breakfast, ma.lunch, ma.dinner, ma.guest_meals
    FROM students s
    LEFT JOIN mess_attendance ma ON s.id = ma.student_id AND ma.date = ?
    WHERE s.is_active = 1
    ORDER BY s.first_name, s.last_name
  `;

  db.all(query, [today], (err, records) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching mess attendance'
      });
    }

    res.json({
      success: true,
      data: records,
      date: today
    });
  });
});

// @route   POST /api/mess/attendance
// @desc    Mark mess attendance
// @access  Private (Admin, MessStaff, Accountant)
router.post('/attendance',
  auth,
  authorize('Admin', 'MessStaff', 'Accountant'),
  [
    body('student_id').isInt().withMessage('Student ID is required'),
    body('date').isISO8601().withMessage('Valid date is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { student_id, date, breakfast, lunch, dinner, guest_meals, notes } = req.body;

    db.run(
      `INSERT INTO mess_attendance (student_id, date, breakfast, lunch, dinner, guest_meals, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(student_id, date) 
       DO UPDATE SET
         breakfast = excluded.breakfast,
         lunch = excluded.lunch,
         dinner = excluded.dinner,
         guest_meals = excluded.guest_meals,
         notes = excluded.notes,
         updated_at = CURRENT_TIMESTAMP`,
      [student_id, date, breakfast ? 1 : 0, lunch ? 1 : 0, dinner ? 1 : 0, guest_meals || 0, notes],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error marking mess attendance'
          });
        }

        res.json({
          success: true,
          message: 'Mess attendance marked successfully'
        });
      }
    );
  }
);

// @route   GET /api/mess/bills
// @desc    Get mess bills
// @access  Private
router.get('/bills', auth, (req, res) => {
  const { student_id, bill_month, status } = req.query;
  
  let query = `
    SELECT mb.*, s.student_id as student_code, s.first_name, s.last_name, s.roll_no
    FROM mess_bills mb
    JOIN students s ON mb.student_id = s.id
    WHERE 1=1
  `;
  const params = [];

  if (student_id) {
    query += ' AND mb.student_id = ?';
    params.push(student_id);
  }

  if (bill_month) {
    query += ' AND mb.bill_month = ?';
    params.push(bill_month);
  }

  if (status) {
    query += ' AND mb.status = ?';
    params.push(status);
  }

  query += ' ORDER BY mb.bill_month DESC, s.first_name';

  db.all(query, params, (err, bills) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching bills'
      });
    }

    res.json({
      success: true,
      data: bills
    });
  });
});

// @route   POST /api/mess/generate-bills
// @desc    Generate monthly mess bills
// @access  Private (Admin, Accountant)
router.post('/generate-bills',
  auth,
  authorize('Admin', 'Accountant'),
  [
    body('bill_month').matches(/^\d{4}-\d{2}$/).withMessage('Bill month must be in YYYY-MM format')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { bill_month } = req.body;
    const [year, month] = bill_month.split('-');
    
    // Get date range for the month
    const startDate = `${bill_month}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    // Get settings
    db.all('SELECT setting_key, setting_value FROM settings', [], (err, settings) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error fetching settings'
        });
      }

      const settingsMap = {};
      settings.forEach(s => {
        settingsMap[s.setting_key] = parseFloat(s.setting_value) || 0;
      });

      const daily_rate = settingsMap.mess_daily_rate || 100;
      const monthly_rate = settingsMap.mess_monthly_rate || 3000;
      const guest_meal_rate = settingsMap.guest_meal_rate || 50;

      // Get all active students
      db.all('SELECT id FROM students WHERE is_active = 1', [], (err, students) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error fetching students'
          });
        }

        let billsGenerated = 0;
        let errors = 0;

        db.serialize(() => {
          students.forEach(student => {
            // Get mess attendance for the month
            db.get(
              `SELECT 
                COUNT(*) as total_days,
                SUM(breakfast + lunch + dinner) as meal_count,
                SUM(breakfast) as breakfast_count,
                SUM(lunch) as lunch_count,
                SUM(dinner) as dinner_count,
                SUM(guest_meals) as guest_meals
               FROM mess_attendance
               WHERE student_id = ? AND date BETWEEN ? AND ?`,
              [student.id, startDate, endDate],
              (err, attendance) => {
                if (err) {
                  errors++;
                  return;
                }

                const totalDays = new Date(year, month, 0).getDate();
                const presentDays = attendance.total_days || 0;
                const breakfastCount = attendance.breakfast_count || 0;
                const lunchCount = attendance.lunch_count || 0;
                const dinnerCount = attendance.dinner_count || 0;
                const guestMeals = attendance.guest_meals || 0;

                // Calculate base amount (use monthly rate if present for most days, else daily rate)
                const baseAmount = presentDays >= (totalDays * 0.8) 
                  ? monthly_rate 
                  : (breakfastCount + lunchCount + dinnerCount) * daily_rate / 3;

                const guestMealCharges = guestMeals * guest_meal_rate;
                const totalAmount = baseAmount + guestMealCharges;

                const dueDate = new Date(year, month, 10).toISOString().split('T')[0]; // 10th of next month

                db.run(
                  `INSERT INTO mess_bills (
                    student_id, bill_month, total_days, present_days,
                    breakfast_count, lunch_count, dinner_count, guest_meals,
                    daily_rate, monthly_rate, base_amount, guest_meal_charges,
                    total_amount, status, generated_date, due_date
                  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Generated', DATE('now'), ?)
                  ON CONFLICT(student_id, bill_month)
                  DO UPDATE SET
                    total_days = excluded.total_days,
                    present_days = excluded.present_days,
                    breakfast_count = excluded.breakfast_count,
                    lunch_count = excluded.lunch_count,
                    dinner_count = excluded.dinner_count,
                    guest_meals = excluded.guest_meals,
                    base_amount = excluded.base_amount,
                    guest_meal_charges = excluded.guest_meal_charges,
                    total_amount = excluded.total_amount,
                    updated_at = CURRENT_TIMESTAMP`,
                  [
                    student.id, bill_month, totalDays, presentDays,
                    breakfastCount, lunchCount, dinnerCount, guestMeals,
                    daily_rate, monthly_rate, baseAmount, guestMealCharges,
                    totalAmount, dueDate
                  ],
                  (err) => {
                    if (err) {
                      errors++;
                    } else {
                      billsGenerated++;
                    }
                  }
                );
              }
            );
          });
        });

        // Give it a moment to process
        setTimeout(() => {
          res.json({
            success: true,
            message: `Generated ${billsGenerated} bills for ${bill_month}`,
            errors: errors
          });
        }, 1000);
      });
    });
  }
);

// @route   PUT /api/mess/bills/:id
// @desc    Update mess bill (adjustments, discounts)
// @access  Private (Admin, Accountant)
router.put('/bills/:id',
  auth,
  authorize('Admin', 'Accountant'),
  (req, res) => {
    const { adjustments, discount, notes, status } = req.body;

    // Get current bill
    db.get('SELECT * FROM mess_bills WHERE id = ?', [req.params.id], (err, bill) => {
      if (err || !bill) {
        return res.status(404).json({
          success: false,
          message: 'Bill not found'
        });
      }

      const newAdjustments = adjustments !== undefined ? adjustments : bill.adjustments;
      const newDiscount = discount !== undefined ? discount : bill.discount;
      const totalAmount = bill.base_amount + bill.guest_meal_charges + newAdjustments - newDiscount;

      db.run(
        `UPDATE mess_bills SET
          adjustments = ?,
          discount = ?,
          total_amount = ?,
          notes = COALESCE(?, notes),
          status = COALESCE(?, status),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [newAdjustments, newDiscount, totalAmount, notes, status, req.params.id],
        function(err) {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Error updating bill'
            });
          }

          res.json({
            success: true,
            message: 'Bill updated successfully'
          });
        }
      );
    });
  }
);

// @route   GET /api/mess/bills/:id
// @desc    Get bill details
// @access  Private
router.get('/bills/:id', auth, (req, res) => {
  db.get(
    `SELECT mb.*, s.student_id as student_code, s.first_name, s.last_name, 
            s.roll_no, s.email, s.phone
     FROM mess_bills mb
     JOIN students s ON mb.student_id = s.id
     WHERE mb.id = ?`,
    [req.params.id],
    (err, bill) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }

      if (!bill) {
        return res.status(404).json({
          success: false,
          message: 'Bill not found'
        });
      }

      res.json({
        success: true,
        data: bill
      });
    }
  );
});

module.exports = router;

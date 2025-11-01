const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../database/schema');
const { auth, authorize } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// @route   GET /api/payments
// @desc    Get all payments
// @access  Private
router.get('/', auth, (req, res) => {
  const { student_id, payment_type, status, start_date, end_date } = req.query;
  
  let query = `
    SELECT p.*, s.student_id as student_code, s.first_name, s.last_name, s.roll_no
    FROM payments p
    JOIN students s ON p.student_id = s.id
    WHERE 1=1
  `;
  const params = [];

  if (student_id) {
    query += ' AND p.student_id = ?';
    params.push(student_id);
  }

  if (payment_type) {
    query += ' AND p.payment_type = ?';
    params.push(payment_type);
  }

  if (status) {
    query += ' AND p.status = ?';
    params.push(status);
  }

  if (start_date && end_date) {
    query += ' AND p.payment_date BETWEEN ? AND ?';
    params.push(start_date, end_date);
  }

  query += ' ORDER BY p.payment_date DESC, p.id DESC';

  db.all(query, params, (err, payments) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error fetching payments'
      });
    }

    res.json({
      success: true,
      data: payments
    });
  });
});

// @route   GET /api/payments/:id
// @desc    Get payment by ID
// @access  Private
router.get('/:id', auth, (req, res) => {
  db.get(
    `SELECT p.*, s.student_id as student_code, s.first_name, s.last_name, 
            s.roll_no, s.email, s.phone, u.username as received_by_name
     FROM payments p
     JOIN students s ON p.student_id = s.id
     LEFT JOIN users u ON p.received_by = u.id
     WHERE p.id = ?`,
    [req.params.id],
    (err, payment) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Server error'
        });
      }

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      res.json({
        success: true,
        data: payment
      });
    }
  );
});

// @route   POST /api/payments
// @desc    Record a payment (offline)
// @access  Private (Admin, Accountant)
router.post('/',
  auth,
  authorize('Admin', 'Accountant'),
  [
    body('student_id').isInt().withMessage('Student ID is required'),
    body('payment_type').isIn(['Mess', 'Rent', 'Security', 'Other']).withMessage('Invalid payment type'),
    body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
    body('payment_method').isIn(['Cash', 'Cheque', 'BankTransfer', 'UPI']).withMessage('Invalid payment method'),
    body('payment_date').isISO8601().withMessage('Valid payment date is required')
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const {
      student_id, payment_type, amount, payment_method,
      payment_date, transaction_id, reference_id, reference_type, notes
    } = req.body;

    // Generate receipt number
    const receiptNumber = `RCP${Date.now()}${Math.floor(Math.random() * 1000)}`;

    db.run(
      `INSERT INTO payments (
        student_id, payment_type, amount, payment_method, payment_date,
        receipt_number, transaction_id, reference_id, reference_type,
        status, received_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Completed', ?, ?)`,
      [
        student_id, payment_type, amount, payment_method, payment_date,
        receiptNumber, transaction_id, reference_id, reference_type,
        req.user.id, notes
      ],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error recording payment'
          });
        }

        // If payment is for a mess bill, update bill status
        if (payment_type === 'Mess' && reference_type === 'mess_bill' && reference_id) {
          db.run(
            'UPDATE mess_bills SET status = "Paid" WHERE id = ?',
            [reference_id]
          );
        }

        res.status(201).json({
          success: true,
          message: 'Payment recorded successfully',
          data: {
            id: this.lastID,
            receipt_number: receiptNumber
          }
        });
      }
    );
  }
);

// @route   PUT /api/payments/:id
// @desc    Update payment
// @access  Private (Admin, Accountant)
router.put('/:id',
  auth,
  authorize('Admin', 'Accountant'),
  (req, res) => {
    const { status, notes, transaction_id } = req.body;

    db.run(
      `UPDATE payments SET
        status = COALESCE(?, status),
        notes = COALESCE(?, notes),
        transaction_id = COALESCE(?, transaction_id),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [status, notes, transaction_id, req.params.id],
      function(err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error updating payment'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            success: false,
            message: 'Payment not found'
          });
        }

        res.json({
          success: true,
          message: 'Payment updated successfully'
        });
      }
    );
  }
);

// @route   GET /api/payments/student/:student_id/balance
// @desc    Get student's payment balance
// @access  Private
router.get('/student/:student_id/balance', auth, (req, res) => {
  const studentId = req.params.student_id;

  // Get total dues from mess bills
  db.get(
    `SELECT 
      COALESCE(SUM(CASE WHEN status != 'Paid' THEN total_amount ELSE 0 END), 0) as total_dues,
      COALESCE(SUM(total_amount), 0) as total_billed
     FROM mess_bills
     WHERE student_id = ?`,
    [studentId],
    (err, bills) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error calculating dues'
        });
      }

      // Get total payments
      db.get(
        `SELECT 
          COALESCE(SUM(CASE WHEN status = 'Completed' THEN amount ELSE 0 END), 0) as total_paid
         FROM payments
         WHERE student_id = ?`,
        [studentId],
        (err, payments) => {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Error calculating payments'
            });
          }

          const totalDues = bills.total_dues || 0;
          const totalPaid = payments.total_paid || 0;
          const balance = totalDues - totalPaid;

          res.json({
            success: true,
            data: {
              total_billed: bills.total_billed || 0,
              total_dues: totalDues,
              total_paid: totalPaid,
              balance: balance,
              status: balance > 0 ? 'Due' : balance < 0 ? 'Credit' : 'Clear'
            }
          });
        }
      );
    }
  );
});

// @route   GET /api/payments/:id/receipt
// @desc    Generate payment receipt PDF
// @access  Private
router.get('/:id/receipt', auth, (req, res) => {
  db.get(
    `SELECT p.*, s.student_id as student_code, s.first_name, s.last_name, 
            s.roll_no, s.email, s.phone, s.address, u.username as received_by_name
     FROM payments p
     JOIN students s ON p.student_id = s.id
     LEFT JOIN users u ON p.received_by = u.id
     WHERE p.id = ?`,
    [req.params.id],
    (err, payment) => {
      if (err || !payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Get hostel name from settings
      db.get(
        "SELECT setting_value FROM settings WHERE setting_key = 'hostel_name'",
        [],
        (err, setting) => {
          const hostelName = setting ? setting.setting_value : 'Boys Hostel';

          // Create PDF
          const doc = new PDFDocument({ margin: 50 });

          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename=receipt_${payment.receipt_number}.pdf`);

          doc.pipe(res);

          // Header
          doc.fontSize(20).text(hostelName, { align: 'center' });
          doc.fontSize(14).text('Payment Receipt', { align: 'center' });
          doc.moveDown();

          // Receipt details
          doc.fontSize(10);
          doc.text(`Receipt No: ${payment.receipt_number}`, { align: 'right' });
          doc.text(`Date: ${payment.payment_date}`, { align: 'right' });
          doc.moveDown();

          // Student details
          doc.fontSize(12).text('Student Details:', { underline: true });
          doc.fontSize(10);
          doc.text(`Name: ${payment.first_name} ${payment.last_name}`);
          doc.text(`Student ID: ${payment.student_code}`);
          doc.text(`Roll No: ${payment.roll_no}`);
          doc.moveDown();

          // Payment details
          doc.fontSize(12).text('Payment Details:', { underline: true });
          doc.fontSize(10);
          doc.text(`Payment Type: ${payment.payment_type}`);
          doc.text(`Payment Method: ${payment.payment_method}`);
          if (payment.transaction_id) {
            doc.text(`Transaction ID: ${payment.transaction_id}`);
          }
          doc.text(`Amount Paid: ₹${payment.amount.toFixed(2)}`);
          doc.moveDown();

          if (payment.notes) {
            doc.text(`Notes: ${payment.notes}`);
            doc.moveDown();
          }

          // Footer
          doc.moveDown();
          doc.text(`Received by: ${payment.received_by_name || 'N/A'}`);
          doc.moveDown(2);
          doc.fontSize(8).text('This is a computer-generated receipt.', { align: 'center' });

          doc.end();
        }
      );
    }
  );
});

// @route   GET /api/payments/reports/summary
// @desc    Get payment summary report
// @access  Private (Admin, Accountant)
router.get('/reports/summary',
  auth,
  authorize('Admin', 'Accountant'),
  (req, res) => {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [];

    if (start_date && end_date) {
      dateFilter = 'WHERE payment_date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    const query = `
      SELECT 
        payment_type,
        payment_method,
        COUNT(*) as transaction_count,
        SUM(amount) as total_amount
      FROM payments
      ${dateFilter}
      GROUP BY payment_type, payment_method
    `;

    db.all(query, params, (err, summary) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error generating report'
        });
      }

      res.json({
        success: true,
        data: summary,
        period: start_date && end_date ? { start_date, end_date } : 'All time'
      });
    });
  }
);

module.exports = router;

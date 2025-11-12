const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const markAttendanceValidation = [
  body('batchId')
    .notEmpty()
    .withMessage('Batch ID is required')
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Date must be a valid date (YYYY-MM-DD)'),
  body('attendance')
    .isArray({ min: 1 })
    .withMessage('Attendance array is required and must not be empty'),
  body('attendance.*.studentId')
    .notEmpty()
    .withMessage('Student ID is required for each attendance record')
    .isInt({ min: 1 })
    .withMessage('Student ID must be a valid integer'),
  body('attendance.*.status')
    .notEmpty()
    .withMessage('Status is required for each attendance record')
    .isIn(['present', 'absent'])
    .withMessage('Status must be either "present" or "absent"'),
];

// Routes
router.post(
  '/mark',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  markAttendanceValidation,
  attendanceController.markAttendance
);

router.get(
  '/',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  query('batchId')
    .notEmpty()
    .withMessage('Batch ID is required')
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
  query('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Date must be a valid date (YYYY-MM-DD)'),
  attendanceController.getAttendance
);

router.get(
  '/batch/:batchId/history',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  query('startDate').optional().isISO8601().withMessage('Start date must be a valid date (YYYY-MM-DD)'),
  query('endDate').optional().isISO8601().withMessage('End date must be a valid date (YYYY-MM-DD)'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  attendanceController.getAttendanceHistory
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['present', 'absent'])
    .withMessage('Status must be either "present" or "absent"'),
  attendanceController.updateAttendance
);

module.exports = router;


const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const feeController = require('../controllers/feeController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const createFeeValidation = [
  body('studentId')
    .notEmpty()
    .withMessage('Student ID is required')
    .isInt({ min: 1 })
    .withMessage('Student ID must be a valid integer'),
  body('amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid date (YYYY-MM-DD)'),
  body('semester')
    .optional()
    .trim(),
  body('useFeeStructure')
    .optional()
    .isBoolean()
    .withMessage('useFeeStructure must be a boolean'),
  body('standard')
    .optional()
    .trim(),
];

const markPaidValidation = [
  body('paidOn')
    .optional()
    .isISO8601()
    .withMessage('Paid on date must be a valid date (YYYY-MM-DD)'),
];

// Routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  createFeeValidation,
  feeController.createFee
);

router.put(
  '/:id/mark-paid',
  authenticate,
  authorize('admin', 'owner'),
  markPaidValidation,
  feeController.markFeePaid
);

router.get(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  feeController.getAllFees
);

router.get(
  '/pending',
  authenticate,
  authorize('admin', 'owner'),
  feeController.getPendingFees
);

router.get(
  '/student/:studentId',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  feeController.getFeesByStudent
);

router.get(
  '/student/:studentId/summary',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  feeController.getFeeSummary
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  body('amount').optional().isFloat({ min: 0 }),
  body('dueDate').optional().isISO8601(),
  body('semester').optional().trim(),
  body('status').optional().isIn(['pending', 'paid', 'overdue']),
  feeController.updateFee
);

router.post(
  '/:id/send-reminder',
  authenticate,
  authorize('admin', 'owner'),
  feeController.sendFeeReminder
);

module.exports = router;


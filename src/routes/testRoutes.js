const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const testController = require('../controllers/testController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const createTestValidation = [
  body('batchId')
    .notEmpty()
    .withMessage('Batch ID is required')
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Title must be between 2 and 200 characters'),
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isISO8601()
    .withMessage('Date must be a valid date (YYYY-MM-DD)'),
  body('totalMarks')
    .notEmpty()
    .withMessage('Total marks is required')
    .isFloat({ min: 1 })
    .withMessage('Total marks must be a positive number'),
];

const uploadResultsValidation = [
  body('results')
    .isArray({ min: 1 })
    .withMessage('Results array is required and must not be empty'),
  body('results.*.studentId')
    .notEmpty()
    .withMessage('Student ID is required for each result')
    .isInt({ min: 1 })
    .withMessage('Student ID must be a valid integer'),
  body('results.*.marksObtained')
    .notEmpty()
    .withMessage('Marks obtained is required for each result')
    .isFloat({ min: 0 })
    .withMessage('Marks obtained must be a non-negative number'),
];

// Routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  createTestValidation,
  testController.createTest
);

router.get(
  '/batch/:batchId',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  testController.getTestsByBatch
);

router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  testController.getTestById
);

router.post(
  '/:id/results',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  uploadResultsValidation,
  testController.uploadTestResults
);

router.get(
  '/:id/results',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  testController.getTestResults
);

module.exports = router;


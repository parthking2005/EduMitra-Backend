const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const studentController = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const updateStudentValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('parentName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Parent name must be between 2 and 100 characters'),
  body('parentPhone')
    .optional()
    .trim()
    .custom((value) => {
      if (!value) return true; // Optional field
      if (value.length !== 10) {
        throw new Error('Parent phone number must be exactly 10 digits');
      }
      if (!/^\d{10}$/.test(value)) {
        throw new Error('Parent phone number must contain only digits');
      }
      return true;
    }),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .optional()
    .trim()
    .custom((value) => {
      if (!value) return true; // Optional field
      if (value.length !== 10) {
        throw new Error('Phone number must be exactly 10 digits');
      }
      if (!/^\d{10}$/.test(value)) {
        throw new Error('Phone number must contain only digits');
      }
      return true;
    }),
  body('standard')
    .optional()
    .trim(),
  body('batchId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
];

// Routes
router.get(
  '/',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  query('batchId').optional().isInt({ min: 1 }).withMessage('Batch ID must be a valid integer'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  studentController.getStudents
);

router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  studentController.getStudentById
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  updateStudentValidation,
  studentController.updateStudent
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  studentController.deleteStudent
);

module.exports = router;


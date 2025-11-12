const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules for admin registration
const registerAdminValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];

// Validation rules for teacher registration
const createTeacherValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .isLength({ min: 10, max: 10 })
    .withMessage('Phone number must be exactly 10 digits')
    .matches(/^\d{10}$/)
    .withMessage('Phone number must contain only digits'),
  body('standard')
    .trim()
    .notEmpty()
    .withMessage('Standard is required'),
  body('subjects')
    .notEmpty()
    .withMessage('Subjects are required')
    .custom((value) => {
      if (Array.isArray(value) && value.length > 0) return true;
      if (typeof value === 'string' && value.trim().length > 0) return true;
      throw new Error('Subjects must be provided as an array or comma-separated string');
    }),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('batch_ids')
    .optional()
    .isArray()
    .withMessage('Batch IDs must be an array'),
  body('batch_ids.*')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Each batch ID must be a valid integer'),
];

// Validation rules for student registration
const createStudentValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('parentName')
    .trim()
    .notEmpty()
    .withMessage('Parent name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Parent name must be between 2 and 100 characters'),
  body('parentPhone')
    .trim()
    .notEmpty()
    .withMessage('Parent phone number is required')
    .isLength({ min: 10, max: 10 })
    .withMessage('Parent phone number must be exactly 10 digits')
    .matches(/^\d{10}$/)
    .withMessage('Parent phone number must contain only digits'),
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
    .notEmpty()
    .withMessage('Batch ID is required')
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
  body('joiningDate')
    .optional()
    .isISO8601()
    .withMessage('Joining date must be a valid date (YYYY-MM-DD)'),
];

// Routes - All protected, admin/owner only
router.post(
  '/register',
  registerAdminValidation,
  adminController.registerAdmin
);

router.get(
  '/dashboard/stats',
  authenticate,
  authorize('admin', 'owner'),
  adminController.getDashboardStats
);

router.get(
  '/teachers',
  authenticate,
  authorize('admin', 'owner'),
  adminController.getTeachers
);

router.post(
  '/create-teacher',
  authenticate,
  authorize('admin', 'owner'),
  createTeacherValidation,
  adminController.createTeacher
);

router.post(
  '/create-student',
  authenticate,
  authorize('admin', 'owner'),
  createStudentValidation,
  adminController.createStudent
);

module.exports = router;


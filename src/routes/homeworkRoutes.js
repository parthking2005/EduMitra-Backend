const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const homeworkController = require('../controllers/homeworkController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const createHomeworkValidation = [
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
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),
  body('createdBy')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Created by must be a valid integer'),
  body('sendNow')
    .optional()
    .isBoolean()
    .withMessage('sendNow must be a boolean'),
];

// Routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  createHomeworkValidation,
  homeworkController.createHomework
);

router.get(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  query('type').optional().isIn(['homework', 'notice']).withMessage('Type must be either "homework" or "notice"'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  homeworkController.getAllHomework
);

router.get(
  '/batch/:batchId',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  query('type').optional().isIn(['homework', 'notice']).withMessage('Type must be either "homework" or "notice"'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  homeworkController.getHomeworkByBatch
);

router.get(
  '/my',
  authenticate,
  authorize('teacher'),
  query('type').optional().isIn(['homework', 'notice']).withMessage('Type must be either "homework" or "notice"'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  homeworkController.getMyHomeworkAndNotices
);

router.post(
  '/notice',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  createHomeworkValidation,
  homeworkController.createNotice
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Title must be between 2 and 200 characters'),
  body('description')
    .optional()
    .trim(),
  body('batchId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Batch ID must be a valid integer'),
  homeworkController.updateHomework
);

router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  homeworkController.getHomeworkById
);

module.exports = router;


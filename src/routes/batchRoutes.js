const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const batchController = require('../controllers/batchController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const createBatchValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Batch name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Batch name must be between 2 and 100 characters'),
  body('standard')
    .optional()
    .trim(),
  body('startTime')
    .optional()
    .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Start time must be in HH:MM format (24-hour)'),
  body('endTime')
    .optional()
    .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('End time must be in HH:MM format (24-hour)'),
  body('daysOfWeek')
    .optional()
    .isArray()
    .withMessage('Days of week must be an array'),
  body('daysOfWeek.*')
    .optional()
    .isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
    .withMessage('Each day must be a valid day of the week'),
  body('teacherIds')
    .optional()
    .isArray()
    .withMessage('Teacher IDs must be an array'),
  body('teacherIds.*')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Each teacher ID must be a valid integer'),
];

const updateBatchValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Batch name must be between 2 and 100 characters'),
  body('standard')
    .optional()
    .trim(),
  body('startTime')
    .optional()
    .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Start time must be in HH:MM format (24-hour)'),
  body('endTime')
    .optional()
    .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('End time must be in HH:MM format (24-hour)'),
  body('daysOfWeek')
    .optional()
    .isArray()
    .withMessage('Days of week must be an array'),
  body('daysOfWeek.*')
    .optional()
    .isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
    .withMessage('Each day must be a valid day of the week'),
  body('teacherIds')
    .optional()
    .isArray()
    .withMessage('Teacher IDs must be an array'),
  body('teacherIds.*')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Each teacher ID must be a valid integer'),
];

// Routes
router.post(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  createBatchValidation,
  batchController.createBatch
);

router.get(
  '/',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  batchController.getBatches
);

router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  batchController.getBatchById
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  updateBatchValidation,
  batchController.updateBatch
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  batchController.deleteBatch
);

module.exports = router;


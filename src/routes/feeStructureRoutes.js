const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const feeStructureController = require('../controllers/feeStructureController');
const { authenticate, authorize } = require('../middleware/auth');

// Validation rules
const createFeeStructureValidation = [
  body('standard')
    .trim()
    .notEmpty()
    .withMessage('Standard is required')
    .custom((value) => {
      const standardNum = parseInt(value);
      if (isNaN(standardNum) || standardNum < 1 || standardNum > 12) {
        throw new Error('Standard must be between 1 and 12');
      }
      return true;
    }),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('semester')
    .trim()
    .notEmpty()
    .withMessage('Semester is required'),
  body('description')
    .optional()
    .trim(),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean'),
];

const updateFeeStructureValidation = [
  body('standard')
    .optional()
    .trim()
    .custom((value) => {
      if (!value) return true; // Optional field
      const standardNum = parseInt(value);
      if (isNaN(standardNum) || standardNum < 1 || standardNum > 12) {
        throw new Error('Standard must be between 1 and 12');
      }
      return true;
    }),
  body('amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('semester')
    .optional()
    .trim(),
  body('description')
    .optional()
    .trim(),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean'),
];

// Routes - All protected, admin/owner only
router.post(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  createFeeStructureValidation,
  feeStructureController.createFeeStructure
);

router.get(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  feeStructureController.getAllFeeStructures
);

router.get(
  '/standard/:standard',
  authenticate,
  authorize('admin', 'owner'),
  feeStructureController.getFeeStructuresByStandard
);

router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  feeStructureController.getFeeStructureById
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  updateFeeStructureValidation,
  feeStructureController.updateFeeStructure
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  feeStructureController.deleteFeeStructure
);

module.exports = router;

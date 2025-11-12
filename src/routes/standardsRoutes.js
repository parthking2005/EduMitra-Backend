const express = require('express');
const router = express.Router();
const standardsController = require('../controllers/standardsController');

/**
 * @route   GET /api/standards
 * @desc    Get all available standards (Class 1-12)
 * @access  Public (can be made protected if needed)
 */
router.get('/', standardsController.getAllStandards);

/**
 * @route   GET /api/subjects/:standard
 * @desc    Get subjects for a specific standard
 * @access  Public (can be made protected if needed)
 * @param   {string} standard - Standard name (e.g., 'Class 1', 'Class 11')
 */
router.get('/subjects/:standard', standardsController.getSubjects);

module.exports = router;


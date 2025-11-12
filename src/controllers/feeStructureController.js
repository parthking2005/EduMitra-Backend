const FeeStructure = require('../models/FeeStructure');
const { validationResult } = require('express-validator');

// Create fee structure
const createFeeStructure = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { standard, amount, semester, description, is_active } = req.body;

    // Check if fee structure already exists for this standard and semester (including inactive)
    const existing = await FeeStructure.findByStandardAndSemester(standard, semester, true);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Fee structure already exists for this standard and semester',
      });
    }

    const feeStructure = await FeeStructure.create({
      standard,
      amount,
      semester,
      description,
      is_active: is_active !== false,
    });

    res.status(201).json({
      success: true,
      message: 'Fee structure created successfully',
      data: {
        feeStructure,
      },
    });
  } catch (error) {
    console.error('Create fee structure error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all fee structures
const getAllFeeStructures = async (req, res) => {
  try {
    const feeStructures = await FeeStructure.getAll();

    res.status(200).json({
      success: true,
      data: {
        feeStructures,
        count: feeStructures.length,
      },
    });
  } catch (error) {
    console.error('Get fee structures error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get fee structure by ID
const getFeeStructureById = async (req, res) => {
  try {
    const { id } = req.params;
    const feeStructure = await FeeStructure.findById(parseInt(id));

    if (!feeStructure) {
      return res.status(404).json({
        success: false,
        message: 'Fee structure not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        feeStructure,
      },
    });
  } catch (error) {
    console.error('Get fee structure error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get fee structures by standard
const getFeeStructuresByStandard = async (req, res) => {
  try {
    const { standard } = req.params;
    const standardNum = parseInt(standard);

    if (isNaN(standardNum) || standardNum < 1 || standardNum > 12) {
      return res.status(400).json({
        success: false,
        message: 'Standard must be between 1 and 12',
      });
    }

    const feeStructures = await FeeStructure.findByStandard(standard);

    res.status(200).json({
      success: true,
      data: {
        feeStructures,
        count: feeStructures.length,
      },
    });
  } catch (error) {
    console.error('Get fee structures by standard error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update fee structure
const updateFeeStructure = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { id } = req.params;
    const updateData = req.body;

    const feeStructure = await FeeStructure.update(parseInt(id), updateData);

    if (!feeStructure) {
      return res.status(404).json({
        success: false,
        message: 'Fee structure not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Fee structure updated successfully',
      data: {
        feeStructure,
      },
    });
  } catch (error) {
    console.error('Update fee structure error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Delete fee structure
const deleteFeeStructure = async (req, res) => {
  try {
    const { id } = req.params;
    const feeStructure = await FeeStructure.delete(parseInt(id));

    if (!feeStructure) {
      return res.status(404).json({
        success: false,
        message: 'Fee structure not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Fee structure deleted successfully',
    });
  } catch (error) {
    console.error('Delete fee structure error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  createFeeStructure,
  getAllFeeStructures,
  getFeeStructureById,
  getFeeStructuresByStandard,
  updateFeeStructure,
  deleteFeeStructure,
};

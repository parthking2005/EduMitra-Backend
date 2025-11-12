const Batch = require('../models/Batch');
const { validationResult } = require('express-validator');

// Create batch
const createBatch = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, startTime, endTime, daysOfWeek, standard, teacherIds } = req.body;

    const batch = await Batch.create({
      name,
      teacher_name: null,
      user_id: null,
      start_time: startTime || null,
      end_time: endTime || null,
      days_of_week: Array.isArray(daysOfWeek) ? daysOfWeek : null,
      standard: standard || null,
      teacher_ids: Array.isArray(teacherIds) ? teacherIds.map(id => parseInt(id)) : null,
    });

    res.status(201).json({
      success: true,
      message: 'Batch created successfully',
      data: {
        batch,
      },
    });
  } catch (error) {
    console.error('Create batch error:', error);
    
    // Handle validation errors from express-validator
    if (error.errors && Array.isArray(error.errors)) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors,
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all batches (filtered by teacher if teacher role)
const getBatches = async (req, res) => {
  try {
    let batches;
    
    // If teacher, only return their batches
    if (req.user.role === 'teacher') {
      batches = await Batch.findByUserId(req.user.id);
    } else {
      // Admin/owner can see all batches
      batches = await Batch.getAll();
    }

    res.status(200).json({
      success: true,
      data: {
        batches,
        count: batches.length,
      },
    });
  } catch (error) {
    console.error('Get batches error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get batch by ID
const getBatchById = async (req, res) => {
  try {
    const { id } = req.params;
    const batch = await Batch.findById(parseInt(id));

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        batch,
      },
    });
  } catch (error) {
    console.error('Get batch error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update batch
const updateBatch = async (req, res) => {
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
    const { name, startTime, endTime, daysOfWeek, standard, teacherIds } = req.body;

    const updateData = {};

    if (name !== undefined) updateData.name = name;
    if (startTime !== undefined) updateData.start_time = startTime || null;
    if (endTime !== undefined) updateData.end_time = endTime || null;
    if (daysOfWeek !== undefined) {
      updateData.days_of_week = Array.isArray(daysOfWeek) ? daysOfWeek : null;
    }
    if (standard !== undefined) updateData.standard = standard || null;
    if (teacherIds !== undefined) {
      updateData.teacher_ids = Array.isArray(teacherIds) ? teacherIds.map(id => parseInt(id)) : [];
    }

    const batch = await Batch.update(parseInt(id), updateData);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Batch updated successfully',
      data: {
        batch,
      },
    });
  } catch (error) {
    console.error('Update batch error:', error);
    
    // Handle validation errors from express-validator
    if (error.errors && Array.isArray(error.errors)) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors,
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Delete batch
const deleteBatch = async (req, res) => {
  try {
    const { id } = req.params;
    const batch = await Batch.delete(parseInt(id));

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Batch deleted successfully',
    });
  } catch (error) {
    console.error('Delete batch error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  createBatch,
  getBatches,
  getBatchById,
  updateBatch,
  deleteBatch,
};


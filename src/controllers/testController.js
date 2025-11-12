const Test = require('../models/Test');
const TestResult = require('../models/TestResult');
const { validationResult } = require('express-validator');

// Create test
const createTest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { batchId, title, date, totalMarks } = req.body;

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    const test = await Test.create({
      batch_id: batchId,
      title,
      date,
      total_marks: totalMarks,
    });

    res.status(201).json({
      success: true,
      message: 'Test created successfully',
      data: {
        test,
      },
    });
  } catch (error) {
    console.error('Create test error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get tests by batch
const getTestsByBatch = async (req, res) => {
  try {
    const { batchId } = req.params;
    const tests = await Test.findByBatchId(parseInt(batchId));

    res.status(200).json({
      success: true,
      data: {
        tests,
        count: tests.length,
      },
    });
  } catch (error) {
    console.error('Get tests error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get test by ID
const getTestById = async (req, res) => {
  try {
    const { id } = req.params;
    const test = await Test.findById(parseInt(id));

    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        test,
      },
    });
  } catch (error) {
    console.error('Get test error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Upload/record test results
const uploadTestResults = async (req, res) => {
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
    const { results } = req.body; // Array of { studentId, marksObtained }

    // Validate test exists
    const test = await Test.findById(parseInt(id));
    if (!test) {
      return res.status(404).json({
        success: false,
        message: 'Test not found',
      });
    }

    // Validate results array
    if (!Array.isArray(results) || results.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Results array is required and must not be empty',
      });
    }

    const createdResults = [];

    for (const result of results) {
      const { studentId, marksObtained } = result;

      // Validate student exists
      const Student = require('../models/Student');
      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: `Student with ID ${studentId} not found`,
        });
      }

      // Validate marks
      if (marksObtained < 0 || marksObtained > test.total_marks) {
        return res.status(400).json({
          success: false,
          message: `Marks obtained (${marksObtained}) must be between 0 and ${test.total_marks}`,
        });
      }

      // Check if result already exists
      const existingResults = await TestResult.findByTestId(parseInt(id));
      const existing = existingResults.find(r => r.student_id === parseInt(studentId));

      let testResult;
      if (existing) {
        // Update existing result
        testResult = await TestResult.update(existing.id, {
          marks_obtained: marksObtained,
        });
      } else {
        // Create new result
        testResult = await TestResult.create({
          test_id: parseInt(id),
          student_id: studentId,
          marks_obtained: marksObtained,
        });
      }

      createdResults.push(testResult);
    }

    res.status(200).json({
      success: true,
      message: 'Test results uploaded successfully',
      data: {
        results: createdResults,
        count: createdResults.length,
      },
    });
  } catch (error) {
    console.error('Upload test results error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get test results
const getTestResults = async (req, res) => {
  try {
    const { id } = req.params;
    const results = await TestResult.findByTestId(parseInt(id));

    res.status(200).json({
      success: true,
      data: {
        results,
        count: results.length,
      },
    });
  } catch (error) {
    console.error('Get test results error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  createTest,
  getTestsByBatch,
  getTestById,
  uploadTestResults,
  getTestResults,
};


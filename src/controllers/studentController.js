const Student = require('../models/Student');
const Batch = require('../models/Batch');
const { validationResult } = require('express-validator');

// Get students (with optional batch filter, filtered by teacher batches if teacher role)
const getStudents = async (req, res) => {
  try {
    const { batchId } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const pool = require('../config/database');

    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be greater than 0',
      });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
    }

    let result;
    
    // If teacher, only return students from their batches
    if (req.user.role === 'teacher') {
      if (batchId) {
        // Verify batch belongs to teacher
        const batch = await Batch.findById(parseInt(batchId));
        if (!batch || batch.user_id !== req.user.id) {
          return res.status(403).json({
            success: false,
            message: 'You do not have access to this batch',
          });
        }
        result = await Student.findByBatchIdPaginated(parseInt(batchId), page, limit);
      } else {
        // Get all students from teacher's batches with pagination
        const teacherBatches = await Batch.findByUserId(req.user.id);
        const batchIds = teacherBatches.map(b => b.id);
        
        if (batchIds.length === 0) {
          result = { students: [], total: 0 };
        } else {
          const offset = (page - 1) * limit;
          const countQuery = `
            SELECT COUNT(*) FROM students 
            WHERE batch_id = ANY($1::bigint[])
          `;
          const dataQuery = `
            SELECT * FROM students 
            WHERE batch_id = ANY($1::bigint[])
            ORDER BY created_at DESC
            LIMIT $2 OFFSET $3
          `;
          const [countResult, dataResult] = await Promise.all([
            pool.query(countQuery, [batchIds]),
            pool.query(dataQuery, [batchIds, limit, offset]),
          ]);
          result = {
            students: dataResult.rows,
            total: parseInt(countResult.rows[0].count, 10),
          };
        }
      }
    } else {
      // Admin/owner can see all students
      if (batchId) {
        result = await Student.findByBatchIdPaginated(parseInt(batchId), page, limit);
      } else {
        result = await Student.getAllPaginated(page, limit);
      }
    }

    const totalPages = Math.ceil(result.total / limit);

    res.status(200).json({
      success: true,
      data: {
        students: result.students,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get student by ID
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(parseInt(id));

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        student,
      },
    });
  } catch (error) {
    console.error('Get student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update student
const updateStudent = async (req, res) => {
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

    // Convert parentName to parent_name if provided
    if (updateData.parentName) {
      updateData.parent_name = updateData.parentName;
      delete updateData.parentName;
    }

    // Convert parentPhone to parent_phone if provided
    if (updateData.parentPhone) {
      updateData.parent_phone = updateData.parentPhone;
      delete updateData.parentPhone;
    }

    // Convert batchId to batch_id if provided
    if (updateData.batchId) {
      updateData.batch_id = updateData.batchId;
      delete updateData.batchId;
    }

    // Convert joiningDate to joining_date if provided
    if (updateData.joiningDate) {
      updateData.joining_date = updateData.joiningDate;
      delete updateData.joiningDate;
    }

    const student = await Student.update(parseInt(id), updateData);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Student updated successfully',
      data: {
        student,
      },
    });
  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Delete student
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.delete(parseInt(id));

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
    });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};


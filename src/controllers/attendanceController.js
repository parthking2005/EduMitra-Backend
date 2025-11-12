const Attendance = require('../models/Attendance');
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const { sendAttendanceNotification } = require('../lib/notificationService');
const Student = require('../models/Student');

// Mark attendance
const markAttendance = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { batchId, date, attendance } = req.body;

    // Validate date is not in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);
    
    if (attendanceDate > today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark attendance for future dates',
      });
    }

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    // If teacher, verify they have access to this batch
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to mark attendance for this batch',
        });
      }
    }

    // Validate attendance array
    if (!Array.isArray(attendance) || attendance.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Attendance array is required and must not be empty',
      });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const results = [];

      // Upsert attendance for each student
      for (const record of attendance) {
        const { studentId, status } = record;

        // Validate student exists
        const Student = require('../models/Student');
        const student = await Student.findById(studentId);
        if (!student) {
          throw new Error(`Student with ID ${studentId} not found`);
        }

        // Validate status
        if (!['present', 'absent'].includes(status)) {
          throw new Error(`Invalid status: ${status}. Must be 'present' or 'absent'`);
        }

        // Check if attendance already exists for this date
        const existingQuery = `
          SELECT id FROM attendance 
          WHERE batch_id = $1 AND student_id = $2 AND date = $3
        `;
        const existing = await client.query(existingQuery, [batchId, studentId, date]);

        let attendanceRecord;
        if (existing.rows.length > 0) {
          // Update existing record
          const updateQuery = `
            UPDATE attendance 
            SET status = $1
            WHERE id = $2
            RETURNING *
          `;
          const updateResult = await client.query(updateQuery, [status, existing.rows[0].id]);
          attendanceRecord = updateResult.rows[0];
        } else {
          // Create new record
          const insertQuery = `
            INSERT INTO attendance (batch_id, student_id, date, status)
            VALUES ($1, $2, $3, $4)
            RETURNING *
          `;
          const insertResult = await client.query(insertQuery, [batchId, studentId, date, status]);
          attendanceRecord = insertResult.rows[0];
        }

        results.push(attendanceRecord);
      }

      await client.query('COMMIT');

      // Send WhatsApp notifications for absent students
      const absentStudents = [];
      for (const record of attendance) {
        if (record.status === 'absent') {
          const student = await Student.findById(record.studentId);
          if (student && student.parent_phone) {
            absentStudents.push({
              student,
              date,
            });
          }
        }
      }

      // Send notifications asynchronously (don't block response)
      if (absentStudents.length > 0) {
        setImmediate(async () => {
          for (const { student, date } of absentStudents) {
            try {
              await sendAttendanceNotification({ student, date });
              console.log(`Sent absence notification to ${student.parent_name} for ${student.name}`);
            } catch (error) {
              console.error(`Failed to send absence notification for ${student.name}:`, error);
            }
            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        });
      }

      res.status(200).json({
        success: true,
        message: 'Attendance marked successfully',
        data: {
          attendance: results,
          count: results.length,
          absentNotifications: absentStudents.length,
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get attendance by batch and date
const getAttendance = async (req, res) => {
  try {
    const { batchId, date } = req.query;

    if (!batchId || !date) {
      return res.status(400).json({
        success: false,
        message: 'batchId and date are required',
      });
    }

    const query = `
      SELECT * FROM attendance 
      WHERE batch_id = $1 AND date = $2
      ORDER BY student_id
    `;
    const result = await pool.query(query, [batchId, date]);

    res.status(200).json({
      success: true,
      data: {
        attendance: result.rows,
        count: result.rows.length,
      },
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get attendance history by batch
const getAttendanceHistory = async (req, res) => {
  try {
    const { batchId } = req.params;
    const { startDate, endDate } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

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

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(parseInt(batchId));
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    // If teacher, verify they have access to this batch
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this batch',
        });
      }
    }

    const Attendance = require('../models/Attendance');
    let result;

    if (startDate && endDate) {
      result = await Attendance.findByBatchAndDateRangePaginated(
        parseInt(batchId),
        page,
        limit,
        startDate,
        endDate
      );
    } else {
      // Get last 30 days by default
      const endDateDefault = new Date().toISOString().split('T')[0];
      const startDateDefault = new Date();
      startDateDefault.setDate(startDateDefault.getDate() - 30);
      result = await Attendance.findByBatchAndDateRangePaginated(
        parseInt(batchId),
        page,
        limit,
        startDateDefault.toISOString().split('T')[0],
        endDateDefault
      );
    }

    const totalPages = Math.ceil(result.total / limit);

    res.status(200).json({
      success: true,
      data: {
        attendance: result.attendance,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error('Get attendance history error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update attendance record
const updateAttendance = async (req, res) => {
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
    const { status } = req.body;

    const Attendance = require('../models/Attendance');
    const attendance = await Attendance.findById(parseInt(id));
    
    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found',
      });
    }

    // Validate date is not in the future
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const attendanceDate = new Date(attendance.date);
    attendanceDate.setHours(0, 0, 0, 0);
    
    if (attendanceDate > today) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update attendance for future dates',
      });
    }

    // Verify batch access for teachers
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const Batch = require('../models/Batch');
      const batch = await Batch.findById(attendance.batch_id);
      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found',
        });
      }
      
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this attendance record',
        });
      }
    }

    const oldStatus = attendance.status;
    const updatedAttendance = await Attendance.update(parseInt(id), { status });

    // Send notification if status changed to absent
    if (oldStatus !== 'absent' && status === 'absent') {
      setImmediate(async () => {
        try {
          const student = await Student.findById(updatedAttendance.student_id);
          if (student && student.parent_phone) {
            await sendAttendanceNotification({
              student,
              date: updatedAttendance.date,
            });
            console.log(`Sent absence notification to ${student.parent_name} for ${student.name}`);
          }
        } catch (error) {
          console.error('Failed to send absence notification:', error);
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully',
      data: {
        attendance: updatedAttendance,
      },
    });
  } catch (error) {
    console.error('Update attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  getAttendanceHistory,
  updateAttendance,
};


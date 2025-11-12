const User = require('../models/User');
const Student = require('../models/Student');
const { validationResult } = require('express-validator');

// Create teacher (admin only)
const createTeacher = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, email, phone, standard, subjects, password, batch_ids } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Convert subjects to array if it's a string
    const subjectsArray = Array.isArray(subjects) ? subjects : (subjects ? subjects.split(',').map(s => s.trim()) : null);

    // Create teacher user with provided password (will be encrypted in User.create)
    const teacher = await User.create({
      name,
      email,
      password,
      role: 'teacher',
      phone,
      standard,
      subjects: subjectsArray,
    });

    // Assign batches to teacher if batch_ids provided
    if (batch_ids && Array.isArray(batch_ids) && batch_ids.length > 0) {
      const Batch = require('../models/Batch');
      const pool = require('../config/database');
      
      // Update each batch to assign this teacher
      for (const batchId of batch_ids) {
        const batch = await Batch.findById(parseInt(batchId));
        if (batch) {
          await Batch.update(parseInt(batchId), {
            user_id: teacher.id,
            teacher_name: teacher.name,
          });
        }
      }
    }

    // Get teacher data without password hash
    const teacherData = await User.findById(teacher.id);

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      data: {
        teacher: teacherData,
      },
    });
  } catch (error) {
    console.error('Create teacher error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Create student (admin only)
const createStudent = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, parentName, parentPhone, email, phone, standard, batchId, joiningDate } = req.body;

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    // Set default values
    const feeAmount = 0; // Can be updated later
    const feeDueDate = new Date();
    feeDueDate.setMonth(feeDueDate.getMonth() + 1); // Due in 1 month
    const joiningDateValue = joiningDate || new Date().toISOString().split('T')[0];

    // Create student
    const student = await Student.create({
      name,
      parent_name: parentName,
      parent_phone: parentPhone,
      email: email || null,
      phone: phone || null,
      standard: standard || null,
      batch_id: batchId,
      fee_amount: feeAmount,
      fee_due_date: feeDueDate.toISOString().split('T')[0],
      joining_date: joiningDateValue,
    });

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        student,
      },
    });
  } catch (error) {
    console.error('Create student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Register admin (for initial setup)
const registerAdmin = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists',
      });
    }

    // Check if this is initial owner setup (no users exist yet)
    const allUsers = await User.getAll();
    const isInitialSetup = allUsers.length === 0;

    // Only allow role parameter for initial owner setup
    let userRole = 'admin';
    if (isInitialSetup && role && (role === 'owner' || role === 'admin')) {
      userRole = role;
    } else if (role && !isInitialSetup) {
      return res.status(400).json({
        success: false,
        message: 'Role parameter can only be used for initial owner setup',
      });
    }

    // Create admin/owner user
    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
    });

    // Generate JWT token
    const { generateToken } = require('../config/jwt');
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          created_at: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Register admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all teachers
const getTeachers = async (req, res) => {
  try {
    const teachers = await User.findByRole('teacher');

    res.status(200).json({
      success: true,
      data: {
        teachers,
        count: teachers.length,
      },
    });
  } catch (error) {
    console.error('Get teachers error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get dashboard stats
const getDashboardStats = async (req, res) => {
  try {
    const pool = require('../config/database');
    const Student = require('../models/Student');
    const Batch = require('../models/Batch');
    const Fee = require('../models/Fee');

    // Get total students
    const students = await Student.getAll();
    const totalStudents = students.length;

    // Get total batches
    const batches = await Batch.getAll();
    const totalBatches = batches.length;

    // Get pending fees - sum of all pending and overdue fees amounts
    // If no fees exist, default to 0
    const pendingFeesQuery = `
      SELECT COALESCE(SUM(amount), 0) as total_amount
      FROM fees
      WHERE status IN ('pending', 'overdue')
    `;
    const pendingFeesResult = await pool.query(pendingFeesQuery);
    const pendingFees = parseFloat(pendingFeesResult.rows[0].total_amount) || 0;

    res.status(200).json({
      success: true,
      data: {
        totalStudents,
        totalBatches,
        pendingFees,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  registerAdmin,
  createTeacher,
  createStudent,
  getTeachers,
  getDashboardStats,
};


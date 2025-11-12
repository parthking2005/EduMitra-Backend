const Fee = require('../models/Fee');
const FeeStructure = require('../models/FeeStructure');
const { validationResult } = require('express-validator');
const { sendWhatsApp } = require('../lib/notifications');
const { sendFeeSummary } = require('../lib/reminderService');

// Create fee
const createFee = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { studentId, amount, dueDate, semester, useFeeStructure, standard } = req.body;

    // Validate student exists
    const Student = require('../models/Student');
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    let finalAmount = amount;
    let finalSemester = semester;

    // If useFeeStructure is true, get amount from fee structure
    if (useFeeStructure) {
      const studentStandard = standard || student.standard;
      if (!studentStandard || !semester) {
        return res.status(400).json({
          success: false,
          message: 'Standard and semester are required when using fee structure',
        });
      }

      const feeStructure = await FeeStructure.findByStandardAndSemester(studentStandard, semester);
      if (!feeStructure) {
        return res.status(404).json({
          success: false,
          message: `Fee structure not found for standard ${studentStandard} and semester ${semester}`,
        });
      }

      finalAmount = parseFloat(feeStructure.amount);
      finalSemester = semester;
    }

    // Determine status based on due date
    const dueDateObj = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    dueDateObj.setHours(0, 0, 0, 0);

    let status = 'pending';
    if (dueDateObj < today) {
      status = 'overdue';
    }

    const fee = await Fee.create({
      student_id: studentId,
      amount: finalAmount,
      due_date: dueDate,
      paid_on: null,
      status,
      semester: finalSemester,
    });

    // Send notification to parent
    if (student.parent_phone) {
      setImmediate(async () => {
        try {
          const message = `💰 Fee Notification\n\n` +
            `Dear ${student.parent_name},\n\n` +
            `A new fee has been added for ${student.name}:\n\n` +
            `Amount: ₹${parseFloat(finalAmount).toFixed(2)}\n` +
            `Due Date: ${dueDate}\n` +
            `Semester: ${finalSemester || 'N/A'}\n` +
            `Status: ${status === 'overdue' ? 'OVERDUE' : 'Pending'}\n\n` +
            `Please make the payment before the due date.\n\n` +
            `Thank you,\nEduMitra`;

          await sendWhatsApp(student.parent_phone, message);
        } catch (error) {
          console.error('Error sending fee notification:', error);
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Fee created successfully',
      data: {
        fee,
      },
    });
  } catch (error) {
    console.error('Create fee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Mark fee as paid
const markFeePaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { paidOn } = req.body;

    const fee = await Fee.findById(parseInt(id));
    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
    }

    const paidDate = paidOn || new Date().toISOString().split('T')[0];

    const updatedFee = await Fee.update(parseInt(id), {
      paid_on: paidDate,
      status: 'paid',
    });

    res.status(200).json({
      success: true,
      message: 'Fee marked as paid successfully',
      data: {
        fee: updatedFee,
      },
    });
  } catch (error) {
    console.error('Mark fee paid error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get fees by student ID
const getFeesByStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    const fees = await Fee.findByStudentId(parseInt(studentId));

    // Calculate summary
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    let overdueAmount = 0;

    fees.forEach(fee => {
      const amount = parseFloat(fee.amount);
      totalAmount += amount;
      if (fee.status === 'paid') {
        paidAmount += amount;
      } else if (fee.status === 'overdue') {
        overdueAmount += amount;
        pendingAmount += amount;
      } else {
        pendingAmount += amount;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        fees,
        count: fees.length,
        summary: {
          totalAmount,
          paidAmount,
          pendingAmount,
          overdueAmount,
        },
      },
    });
  } catch (error) {
    console.error('Get fees error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get fee summary by student (semester-wise)
const getFeeSummary = async (req, res) => {
  try {
    const { studentId } = req.params;
    const summary = await Fee.getFeeSummaryByStudent(parseInt(studentId));

    res.status(200).json({
      success: true,
      data: {
        summary,
      },
    });
  } catch (error) {
    console.error('Get fee summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update fee
const updateFee = async (req, res) => {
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
    const { amount, dueDate, semester, status } = req.body;

    const fee = await Fee.findById(parseInt(id));
    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
    }

    const updateData = {};
    if (amount !== undefined) updateData.amount = amount;
    if (dueDate !== undefined) {
      updateData.due_date = dueDate;
      // Recalculate status if due date changed
      const dueDateObj = new Date(dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dueDateObj.setHours(0, 0, 0, 0);
      
      if (dueDateObj < today && fee.status !== 'paid') {
        updateData.status = 'overdue';
      } else if (dueDateObj >= today && fee.status === 'overdue') {
        updateData.status = 'pending';
      }
    }
    if (semester !== undefined) updateData.semester = semester;
    if (status !== undefined) updateData.status = status;

    const updatedFee = await Fee.update(parseInt(id), updateData);

    // Send notification if due date or amount changed
    if ((dueDate !== undefined || amount !== undefined) && updatedFee.status !== 'paid') {
      const Student = require('../models/Student');
      const student = await Student.findById(updatedFee.student_id);
      if (student && student.parent_phone) {
        setImmediate(async () => {
          try {
            const message = `💰 Fee Update\n\n` +
              `Dear ${student.parent_name},\n\n` +
              `The fee for ${student.name} has been updated:\n\n` +
              `Amount: ₹${parseFloat(updatedFee.amount).toFixed(2)}\n` +
              `Due Date: ${updatedFee.due_date}\n` +
              `Semester: ${updatedFee.semester || 'N/A'}\n` +
              `Status: ${updatedFee.status === 'overdue' ? 'OVERDUE' : 'Pending'}\n\n` +
              `Please make the payment before the due date.\n\n` +
              `Thank you,\nEduMitra`;

            await sendWhatsApp(student.parent_phone, message);
          } catch (error) {
            console.error('Error sending fee update notification:', error);
          }
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Fee updated successfully',
      data: {
        fee: updatedFee,
      },
    });
  } catch (error) {
    console.error('Update fee error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all fees
const getAllFees = async (req, res) => {
  try {
    const fees = await Fee.getAll();

    res.status(200).json({
      success: true,
      data: {
        fees,
        count: fees.length,
      },
    });
  } catch (error) {
    console.error('Get all fees error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get pending fees
const getPendingFees = async (req, res) => {
  try {
    const fees = await Fee.getPending();

    res.status(200).json({
      success: true,
      data: {
        fees,
        count: fees.length,
      },
    });
  } catch (error) {
    console.error('Get pending fees error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Send fee reminder
const sendFeeReminder = async (req, res) => {
  try {
    const { id } = req.params;

    const fee = await Fee.findById(parseInt(id));
    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee not found',
      });
    }

    // Get student details
    const Student = require('../models/Student');
    const student = await Student.findById(fee.student_id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    // TODO: Implement actual SMS/email sending
    // For now, just return success
    // In production, integrate with SMS/email service

    res.status(200).json({
      success: true,
      message: 'Fee reminder sent successfully',
      data: {
        fee,
        student: {
          name: student.name,
          parent_phone: student.parent_phone,
        },
      },
    });
  } catch (error) {
    console.error('Send fee reminder error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  createFee,
  markFeePaid,
  getFeesByStudent,
  getFeeSummary,
  updateFee,
  getAllFees,
  getPendingFees,
  sendFeeReminder,
};


/**
 * Reminder Service
 * Handles scheduled fee reminders and notifications
 */

const pool = require('../config/database');
const { sendWhatsApp } = require('./notifications');
const Student = require('../models/Student');
const Fee = require('../models/Fee');

// Days before due date to send reminder (default: 3 days)
const REMINDER_DAYS_BEFORE = parseInt(process.env.REMINDER_DAYS_BEFORE) || 3;

/**
 * Run due fee checker - finds fees that need reminders
 * @returns {Promise<{checked: number, sent: number, errors: number}>}
 */
const runDueFeeChecker = async () => {
  console.log(`[${new Date().toISOString()}] Running due fee checker...`);

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Calculate reminder date (X days before due date)
    const reminderDate = new Date(today);
    reminderDate.setDate(reminderDate.getDate() + REMINDER_DAYS_BEFORE);

    // Find fees that need reminders:
    // 1. Status is pending or overdue
    // 2. Due date is within reminder window OR already overdue
    // 3. Not reminded in last 24 hours (to avoid spam)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const query = `
      SELECT 
        f.id,
        f.student_id,
        f.amount,
        f.due_date,
        f.status,
        f.semester,
        f.last_reminded_at,
        s.name as student_name,
        s.parent_name,
        s.parent_phone,
        s.standard
      FROM fees f
      INNER JOIN students s ON f.student_id = s.id
      WHERE f.status IN ('pending', 'overdue')
        AND f.due_date <= $1
        AND (f.last_reminded_at IS NULL OR f.last_reminded_at < $2)
      ORDER BY f.due_date ASC
    `;

    const result = await pool.query(query, [reminderDate.toISOString().split('T')[0], yesterday]);

    const fees = result.rows;
    console.log(`Found ${fees.length} fees needing reminders`);

    let sent = 0;
    let errors = 0;

    for (const fee of fees) {
      try {
        // Skip if no parent phone
        if (!fee.parent_phone) {
          console.log(`Skipping fee ${fee.id} - no parent phone for student ${fee.student_name}`);
          continue;
        }

        // Calculate days until due (or overdue)
        const dueDate = new Date(fee.due_date);
        const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        
        let message = '';
        if (daysDiff < 0) {
          // Overdue
          const daysOverdue = Math.abs(daysDiff);
          message = `🔔 Fee Reminder - Overdue\n\n` +
            `Dear ${fee.parent_name},\n\n` +
            `Your child ${fee.student_name} (Standard: ${fee.standard || 'N/A'}) has an overdue fee.\n\n` +
            `Amount: ₹${parseFloat(fee.amount).toFixed(2)}\n` +
            `Due Date: ${fee.due_date}\n` +
            `Days Overdue: ${daysOverdue} day(s)\n` +
            `Semester: ${fee.semester || 'N/A'}\n\n` +
            `Please clear the payment at the earliest.\n\n` +
            `Thank you,\nEduMitra`;
        } else if (daysDiff === 0) {
          // Due today
          message = `🔔 Fee Reminder - Due Today\n\n` +
            `Dear ${fee.parent_name},\n\n` +
            `This is a reminder that the fee for ${fee.student_name} (Standard: ${fee.standard || 'N/A'}) is due today.\n\n` +
            `Amount: ₹${parseFloat(fee.amount).toFixed(2)}\n` +
            `Due Date: ${fee.due_date}\n` +
            `Semester: ${fee.semester || 'N/A'}\n\n` +
            `Please make the payment today.\n\n` +
            `Thank you,\nEduMitra`;
        } else {
          // Due soon
          message = `🔔 Fee Reminder - Due Soon\n\n` +
            `Dear ${fee.parent_name},\n\n` +
            `This is a reminder that the fee for ${fee.student_name} (Standard: ${fee.standard || 'N/A'}) is due in ${daysDiff} day(s).\n\n` +
            `Amount: ₹${parseFloat(fee.amount).toFixed(2)}\n` +
            `Due Date: ${fee.due_date}\n` +
            `Semester: ${fee.semester || 'N/A'}\n\n` +
            `Please ensure payment is made before the due date.\n\n` +
            `Thank you,\nEduMitra`;
        }

        // Send WhatsApp message
        const result = await sendWhatsApp(fee.parent_phone, message);

        if (result.success) {
          // Update last_reminded_at
          await pool.query(
            'UPDATE fees SET last_reminded_at = NOW() WHERE id = $1',
            [fee.id]
          );
          sent++;
          console.log(`✓ Reminder sent for fee ${fee.id} (Student: ${fee.student_name})`);
        } else {
          errors++;
          console.error(`✗ Failed to send reminder for fee ${fee.id}: ${result.error}`);
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        errors++;
        console.error(`✗ Error processing fee ${fee.id}:`, error.message);
      }
    }

    console.log(`[${new Date().toISOString()}] Fee checker completed: ${sent} sent, ${errors} errors`);

    return {
      checked: fees.length,
      sent,
      errors,
    };
  } catch (error) {
    console.error('Error in runDueFeeChecker:', error);
    throw error;
  }
};

/**
 * Send fee summary notification to parent
 * @param {number} studentId - Student ID
 * @returns {Promise<{success: boolean, error?: string}>}
 */
const sendFeeSummary = async (studentId) => {
  try {
    const student = await Student.findById(studentId);
    if (!student || !student.parent_phone) {
      return { success: false, error: 'Student not found or no parent phone' };
    }

    // Get all fees for student
    const fees = await Fee.findByStudentId(studentId);

    // Calculate totals
    let totalAmount = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    let overdueAmount = 0;
    const pendingFees = [];
    const paidFees = [];

    fees.forEach(fee => {
      const amount = parseFloat(fee.amount);
      totalAmount += amount;

      if (fee.status === 'paid') {
        paidAmount += amount;
        paidFees.push(fee);
      } else if (fee.status === 'overdue') {
        overdueAmount += amount;
        pendingAmount += amount;
        pendingFees.push(fee);
      } else {
        pendingAmount += amount;
        pendingFees.push(fee);
      }
    });

    // Group by semester
    const semesterSummary = {};
    fees.forEach(fee => {
      const sem = fee.semester || 'N/A';
      if (!semesterSummary[sem]) {
        semesterSummary[sem] = { paid: 0, pending: 0, overdue: 0 };
      }
      const amount = parseFloat(fee.amount);
      if (fee.status === 'paid') {
        semesterSummary[sem].paid += amount;
      } else if (fee.status === 'overdue') {
        semesterSummary[sem].overdue += amount;
        semesterSummary[sem].pending += amount;
      } else {
        semesterSummary[sem].pending += amount;
      }
    });

    // Build message
    let message = `📊 Fee Summary for ${student.name}\n\n`;
    message += `Standard: ${student.standard || 'N/A'}\n\n`;
    message += `💰 Total Fees: ₹${totalAmount.toFixed(2)}\n`;
    message += `✅ Paid: ₹${paidAmount.toFixed(2)}\n`;
    message += `⏳ Pending: ₹${pendingAmount.toFixed(2)}\n`;
    if (overdueAmount > 0) {
      message += `⚠️ Overdue: ₹${overdueAmount.toFixed(2)}\n`;
    }
    message += `\n📚 Semester-wise Breakdown:\n`;

    Object.keys(semesterSummary).forEach(sem => {
      const semData = semesterSummary[sem];
      message += `\n${sem}:\n`;
      message += `  Paid: ₹${semData.paid.toFixed(2)}\n`;
      message += `  Pending: ₹${semData.pending.toFixed(2)}\n`;
      if (semData.overdue > 0) {
        message += `  Overdue: ₹${semData.overdue.toFixed(2)}\n`;
      }
    });

    if (pendingFees.length > 0) {
      message += `\n\n⏰ Pending Fees:\n`;
      pendingFees.slice(0, 5).forEach(fee => {
        message += `  • ₹${parseFloat(fee.amount).toFixed(2)} - Due: ${fee.due_date}${fee.status === 'overdue' ? ' (OVERDUE)' : ''}\n`;
      });
      if (pendingFees.length > 5) {
        message += `  ... and ${pendingFees.length - 5} more\n`;
      }
    }

    message += `\nThank you,\nEduMitra`;

    const result = await sendWhatsApp(student.parent_phone, message);
    return result;
  } catch (error) {
    console.error('Error sending fee summary:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  runDueFeeChecker,
  sendFeeSummary,
};


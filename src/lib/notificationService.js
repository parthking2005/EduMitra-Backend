const fs = require('fs');
const path = require('path');
const { sendWhatsApp } = require('./notifications');
const Notification = require('../models/Notification');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFile = path.join(logsDir, 'notifications.log');

/**
 * Write notification log to file
 * @param {Object} logData - Log data
 */
const writeLogToFile = (logData) => {
  try {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      phone_number: logData.phone_number,
      title: logData.title,
      subject: logData.subject || null,
      notification_type: logData.notification_type,
      student_id: logData.student_id || null,
      batch_id: logData.batch_id || null,
      status: logData.status,
      message_preview: logData.message ? logData.message.substring(0, 100) : null,
    };

    const logLine = JSON.stringify(logEntry) + '\n';
    fs.appendFileSync(logFile, logLine, 'utf8');
  } catch (error) {
    console.error('Failed to write notification log to file:', error);
  }
};

/**
 * Send notification to student via WhatsApp
 * Logs to file and saves to database
 * @param {Object} notificationData - Notification data
 * @param {string} notificationData.phone_number - Phone number
 * @param {string} notificationData.title - Notification title
 * @param {string} notificationData.subject - Notification subject (optional)
 * @param {string} notificationData.message - Notification message
 * @param {string} notificationData.notification_type - Type: 'attendance', 'homework', 'notice', 'fee', 'other'
 * @param {number} notificationData.student_id - Student ID (optional)
 * @param {number} notificationData.batch_id - Batch ID (optional)
 * @param {Object} notificationData.metadata - Additional metadata (optional)
 * @returns {Promise<{success: boolean, notificationId?: number, error?: string}>}
 */
const sendNotification = async (notificationData) => {
  try {
    const {
      phone_number,
      title,
      subject,
      message,
      notification_type,
      student_id,
      batch_id,
      metadata,
    } = notificationData;

    // Validate required fields
    if (!phone_number || !title || !message || !notification_type) {
      return {
        success: false,
        error: 'Missing required fields: phone_number, title, message, notification_type',
      };
    }

    // Send WhatsApp message
    const whatsappResult = await sendWhatsApp(phone_number, message);
    const status = whatsappResult.success ? 'sent' : 'failed';

    // Save to database
    let notificationId = null;
    try {
      const notification = await Notification.create({
        student_id,
        batch_id,
        phone_number,
        title,
        subject,
        message,
        notification_type,
        status,
        metadata: metadata || {
          whatsapp_message_id: whatsappResult.messageId,
          whatsapp_error: whatsappResult.error,
        },
      });
      notificationId = notification.id;
    } catch (dbError) {
      console.error('Failed to save notification to database:', dbError);
      // Continue even if DB save fails
    }

    // Log to file
    writeLogToFile({
      phone_number,
      title,
      subject,
      notification_type,
      student_id,
      batch_id,
      status,
      message,
    });

    return {
      success: whatsappResult.success,
      notificationId,
      error: whatsappResult.error,
      messageId: whatsappResult.messageId,
    };
  } catch (error) {
    console.error('Send notification error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send bulk notifications
 * Logs each to file and saves to database
 * @param {Array<Object>} notifications - Array of notification data
 * @returns {Promise<Array<{phone: string, success: boolean, notificationId?: number, error?: string}>>}
 */
const sendBulkNotifications = async (notifications) => {
  const results = [];

  for (const notificationData of notifications) {
    const result = await sendNotification(notificationData);
    results.push({
      phone: notificationData.phone_number,
      success: result.success,
      notificationId: result.notificationId,
      error: result.error,
      messageId: result.messageId,
    });

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return results;
};

/**
 * Send notification for attendance (absent student)
 * @param {Object} data - Attendance notification data
 * @param {Object} data.student - Student object
 * @param {string} data.date - Attendance date
 * @returns {Promise<{success: boolean, notificationId?: number, error?: string}>}
 */
const sendAttendanceNotification = async ({ student, date }) => {
  if (!student || !student.parent_phone) {
    return {
      success: false,
      error: 'Student or parent phone number not found',
    };
  }

  const message = `📋 Attendance Alert\n\n` +
    `Dear ${student.parent_name},\n\n` +
    `Your child ${student.name} was marked absent on ${date}.\n\n` +
    `If this is incorrect, please contact the school.\n\n` +
    `Thank you,\nEduMitra`;

  return await sendNotification({
    phone_number: student.parent_phone,
    title: 'Attendance Alert',
    subject: `Absent on ${date}`,
    message,
    notification_type: 'attendance',
    student_id: student.id,
    batch_id: student.batch_id,
    metadata: {
      attendance_date: date,
      student_name: student.name,
      parent_name: student.parent_name,
    },
  });
};

/**
 * Send notification for homework/notice
 * @param {Object} data - Homework/notice notification data
 * @param {Object} data.student - Student object
 * @param {string} data.title - Homework/notice title
 * @param {string} data.description - Homework/notice description
 * @param {string} data.type - Type: 'homework' or 'notice'
 * @returns {Promise<{success: boolean, notificationId?: number, error?: string}>}
 */
const sendHomeworkNotification = async ({ student, title, description, type = 'homework' }) => {
  if (!student || !student.parent_phone) {
    return {
      success: false,
      error: 'Student or parent phone number not found',
    };
  }

  const typeLabel = type === 'notice' ? 'Notice' : 'Homework/Notice';
  const message = `📚 ${typeLabel}\n\n` +
    `Dear ${student.parent_name},\n\n` +
    `New ${type === 'notice' ? 'notice' : 'homework/notice'} has been assigned for ${student.name}:\n\n` +
    `Title: ${title}\n` +
    `Description: ${description}\n\n` +
    `Please ensure your child completes it on time.\n\n` +
    `Thank you,\nEduMitra`;

  return await sendNotification({
    phone_number: student.parent_phone,
    title: typeLabel,
    subject: title,
    message,
    notification_type: type === 'notice' ? 'notice' : 'homework',
    student_id: student.id,
    batch_id: student.batch_id,
    metadata: {
      homework_title: title,
      homework_description: description,
      student_name: student.name,
      parent_name: student.parent_name,
    },
  });
};

module.exports = {
  sendNotification,
  sendBulkNotifications,
  sendAttendanceNotification,
  sendHomeworkNotification,
};


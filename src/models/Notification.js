const pool = require('../config/database');

/**
 * Notification Model
 * Handles database operations for notifications
 */
class Notification {
  /**
   * Create a new notification record
   * @param {Object} notificationData - Notification data
   * @param {number} notificationData.student_id - Student ID (optional)
   * @param {number} notificationData.batch_id - Batch ID (optional)
   * @param {string} notificationData.phone_number - Phone number
   * @param {string} notificationData.title - Notification title
   * @param {string} notificationData.subject - Notification subject (optional)
   * @param {string} notificationData.message - Notification message
   * @param {string} notificationData.notification_type - Type: 'attendance', 'homework', 'notice', 'fee', 'other'
   * @param {string} notificationData.status - Status: 'sent', 'failed', 'pending'
   * @param {Object} notificationData.metadata - Additional metadata (optional)
   * @returns {Promise<Object>} Created notification
   */
  static async create(notificationData) {
    const {
      student_id,
      batch_id,
      phone_number,
      title,
      subject,
      message,
      notification_type,
      status = 'sent',
      metadata = null,
    } = notificationData;

    const query = `
      INSERT INTO notifications (
        student_id, batch_id, phone_number, title, subject, 
        message, notification_type, status, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      student_id || null,
      batch_id || null,
      phone_number,
      title,
      subject || null,
      message,
      notification_type,
      status,
      metadata ? JSON.stringify(metadata) : null,
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  /**
   * Find notification by ID
   * @param {number} id - Notification ID
   * @returns {Promise<Object|null>} Notification or null
   */
  static async findById(id) {
    const query = `
      SELECT 
        n.*,
        s.name as student_name,
        s.parent_name,
        b.name as batch_name
      FROM notifications n
      LEFT JOIN students s ON n.student_id = s.id
      LEFT JOIN batches b ON n.batch_id = b.id
      WHERE n.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Get all notifications with pagination
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Items per page (default: 10)
   * @param {string} type - Filter by notification type (optional)
   * @param {string} status - Filter by status (optional)
   * @returns {Promise<Object>} Notifications and pagination info
   */
  static async getAllPaginated(page = 1, limit = 10, type = null, status = null) {
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];
    let paramCount = 1;

    if (type) {
      conditions.push(`n.notification_type = $${paramCount++}`);
      values.push(type);
    }

    if (status) {
      conditions.push(`n.status = $${paramCount++}`);
      values.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) as total
      FROM notifications n
      ${whereClause}
    `;

    // Build data query with proper parameter numbering
    const limitParam = paramCount++;
    const offsetParam = paramCount++;
    const dataQuery = `
      SELECT 
        n.*,
        s.name as student_name,
        s.parent_name,
        b.name as batch_name
      FROM notifications n
      LEFT JOIN students s ON n.student_id = s.id
      LEFT JOIN batches b ON n.batch_id = b.id
      ${whereClause}
      ORDER BY n.sent_at DESC
      LIMIT $${limitParam} OFFSET $${offsetParam}
    `;

    // Prepare values for count query (without limit/offset)
    const countValues = values.slice();
    // Prepare values for data query (with limit/offset)
    const dataValues = [...values, limit, offset];

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, countValues),
      pool.query(dataQuery, dataValues),
    ]);

    return {
      notifications: dataResult.rows,
      total: parseInt(countResult.rows[0].total),
    };
  }

  /**
   * Get notifications by student ID
   * @param {number} studentId - Student ID
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Items per page (default: 10)
   * @returns {Promise<Object>} Notifications and pagination info
   */
  static async findByStudentId(studentId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM notifications
      WHERE student_id = $1
    `;

    const dataQuery = `
      SELECT 
        n.*,
        s.name as student_name,
        s.parent_name,
        b.name as batch_name
      FROM notifications n
      LEFT JOIN students s ON n.student_id = s.id
      LEFT JOIN batches b ON n.batch_id = b.id
      WHERE n.student_id = $1
      ORDER BY n.sent_at DESC
      LIMIT $2 OFFSET $3
    `;

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, [studentId]),
      pool.query(dataQuery, [studentId, limit, offset]),
    ]);

    return {
      notifications: dataResult.rows,
      total: parseInt(countResult.rows[0].total),
    };
  }

  /**
   * Get notifications by batch ID
   * @param {number} batchId - Batch ID
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Items per page (default: 10)
   * @returns {Promise<Object>} Notifications and pagination info
   */
  static async findByBatchId(batchId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM notifications
      WHERE batch_id = $1
    `;

    const dataQuery = `
      SELECT 
        n.*,
        s.name as student_name,
        s.parent_name,
        b.name as batch_name
      FROM notifications n
      LEFT JOIN students s ON n.student_id = s.id
      LEFT JOIN batches b ON n.batch_id = b.id
      WHERE n.batch_id = $1
      ORDER BY n.sent_at DESC
      LIMIT $2 OFFSET $3
    `;

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, [batchId]),
      pool.query(dataQuery, [batchId, limit, offset]),
    ]);

    return {
      notifications: dataResult.rows,
      total: parseInt(countResult.rows[0].total),
    };
  }

  /**
   * Update notification status
   * @param {number} id - Notification ID
   * @param {string} status - New status
   * @returns {Promise<Object>} Updated notification
   */
  static async updateStatus(id, status) {
    const query = `
      UPDATE notifications
      SET status = $1
      WHERE id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }
}

module.exports = Notification;


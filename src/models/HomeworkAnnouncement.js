const pool = require('../config/database');

class HomeworkAnnouncement {
  static async create(homeworkData) {
    const { batch_id, title, description, created_by, type = 'homework' } = homeworkData;

    const query = `
      INSERT INTO homework_announcements (batch_id, title, description, created_by, type)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await pool.query(query, [batch_id, title, description, created_by, type]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM homework_announcements WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByBatchId(batch_id, type = null) {
    let query = 'SELECT * FROM homework_announcements WHERE batch_id = $1';
    const params = [batch_id];
    
    if (type) {
      query += ' AND type = $2';
      params.push(type);
    }
    
    query += ' ORDER BY sent_on DESC';
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async getAllByTeacher(teacher_id, type = null) {
    let query = `
      SELECT DISTINCT ha.*, b.name as batch_name
      FROM homework_announcements ha
      JOIN batches b ON ha.batch_id = b.id
      LEFT JOIN batch_teachers bt ON b.id = bt.batch_id
      WHERE b.user_id = $1 OR bt.teacher_id = $1
    `;
    const params = [teacher_id];
    
    if (type) {
      query += ' AND ha.type = $2';
      params.push(type);
    }
    
    query += ' ORDER BY ha.sent_on DESC NULLS LAST';
    const result = await pool.query(query, params);
    return result.rows;
  }

  /**
   * Get all homework/notices by teacher with pagination
   * @param {number} teacher_id - Teacher ID
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @param {string|null} type - Optional type filter ('homework' or 'notice')
   * @returns {Promise<{homework: Array, total: number}>}
   */
  static async getAllByTeacherPaginated(teacher_id, page = 1, limit = 10, type = null) {
    const offset = (page - 1) * limit;
    
    let baseQuery = `
      FROM homework_announcements ha
      JOIN batches b ON ha.batch_id = b.id
      LEFT JOIN batch_teachers bt ON b.id = bt.batch_id
      WHERE b.user_id = $1 OR bt.teacher_id = $1
    `;
    const params = [teacher_id];
    let paramCount = 2;
    
    if (type) {
      baseQuery += ` AND ha.type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }
    
    const countQuery = `SELECT COUNT(DISTINCT ha.id) ${baseQuery}`;
    const dataQuery = `
      SELECT DISTINCT ha.*, b.name as batch_name
      ${baseQuery}
      ORDER BY ha.sent_on DESC NULLS LAST
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    params.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, type ? [teacher_id, type] : [teacher_id]),
      pool.query(dataQuery, params),
    ]);

    return {
      homework: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  /**
   * Get homework by batch with pagination
   * @param {number} batch_id - Batch ID
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @param {string|null} type - Optional type filter
   * @returns {Promise<{homework: Array, total: number}>}
   */
  static async findByBatchIdPaginated(batch_id, page = 1, limit = 10, type = null) {
    const offset = (page - 1) * limit;
    let countQuery = 'SELECT COUNT(*) FROM homework_announcements WHERE batch_id = $1';
    let dataQuery = 'SELECT * FROM homework_announcements WHERE batch_id = $1';
    const params = [batch_id];
    let paramCount = 2;

    if (type) {
      countQuery += ' AND type = $2';
      dataQuery += ' AND type = $2';
      params.push(type);
      paramCount++;
    }

    dataQuery += ' ORDER BY sent_on DESC';
    dataQuery += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, type ? [batch_id, type] : [batch_id]),
      pool.query(dataQuery, params),
    ]);

    return {
      homework: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  static async update(id, updateData) {
    const { batch_id, title, description, type } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (batch_id !== undefined) {
      fields.push(`batch_id = $${paramCount++}`);
      values.push(batch_id);
    }
    if (title !== undefined) {
      fields.push(`title = $${paramCount++}`);
      values.push(title);
    }
    if (description !== undefined) {
      fields.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (type !== undefined) {
      fields.push(`type = $${paramCount++}`);
      values.push(type);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE homework_announcements 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM homework_announcements WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  /**
   * Get all homework/notices with pagination (for admin)
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @param {string|null} type - Optional type filter ('homework' or 'notice')
   * @returns {Promise<{homework: Array, total: number}>}
   */
  static async getAllPaginated(page = 1, limit = 10, type = null) {
    const offset = (page - 1) * limit;
    let baseQuery = `
      FROM homework_announcements ha
      JOIN batches b ON ha.batch_id = b.id
    `;
    const params = [];
    let paramCount = 1;
    
    if (type) {
      baseQuery += ` WHERE ha.type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }
    
    const countQuery = `SELECT COUNT(*) ${baseQuery}`;
    const dataQuery = `
      SELECT ha.*, b.name as batch_name
      ${baseQuery}
      ORDER BY ha.sent_on DESC NULLS LAST, ha.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    params.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, type ? [type] : []),
      pool.query(dataQuery, params),
    ]);

    return {
      homework: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }
}

module.exports = HomeworkAnnouncement;


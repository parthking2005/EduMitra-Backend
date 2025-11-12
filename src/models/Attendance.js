const pool = require('../config/database');

class Attendance {
  static async create(attendanceData) {
    const { batch_id, student_id, date, status } = attendanceData;

    const query = `
      INSERT INTO attendance (batch_id, student_id, date, status)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await pool.query(query, [batch_id, student_id, date, status]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM attendance WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByStudentId(student_id) {
    const query = 'SELECT * FROM attendance WHERE student_id = $1 ORDER BY date DESC';
    const result = await pool.query(query, [student_id]);
    return result.rows;
  }

  static async findByBatchId(batch_id) {
    const query = 'SELECT * FROM attendance WHERE batch_id = $1 ORDER BY date DESC';
    const result = await pool.query(query, [batch_id]);
    return result.rows;
  }

  static async findByBatchAndDateRange(batch_id, startDate, endDate) {
    const query = `
      SELECT a.*, s.name as student_name, s.id as student_id
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      WHERE a.batch_id = $1 
      AND a.date >= $2 
      AND a.date <= $3
      ORDER BY a.date DESC, s.name ASC
    `;
    const result = await pool.query(query, [batch_id, startDate, endDate]);
    return result.rows;
  }

  /**
   * Get attendance history by batch with pagination
   * @param {number} batch_id - Batch ID
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @param {string|null} startDate - Optional start date filter
   * @param {string|null} endDate - Optional end date filter
   * @returns {Promise<{attendance: Array, total: number}>}
   */
  static async findByBatchAndDateRangePaginated(batch_id, page = 1, limit = 10, startDate = null, endDate = null) {
    const offset = (page - 1) * limit;
    let baseQuery = `
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      WHERE a.batch_id = $1
    `;
    const params = [batch_id];
    let paramCount = 2;

    if (startDate) {
      baseQuery += ` AND a.date >= $${paramCount}`;
      params.push(startDate);
      paramCount++;
    }
    if (endDate) {
      baseQuery += ` AND a.date <= $${paramCount}`;
      params.push(endDate);
      paramCount++;
    }

    const countQuery = `SELECT COUNT(*) ${baseQuery}`;
    const dataQuery = `
      SELECT a.*, s.name as student_name, s.id as student_id
      ${baseQuery}
      ORDER BY a.date DESC, s.name ASC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;
    params.push(limit, offset);

    const countParams = startDate || endDate 
      ? [batch_id, ...(startDate ? [startDate] : []), ...(endDate ? [endDate] : [])]
      : [batch_id];

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, countParams),
      pool.query(dataQuery, params),
    ]);

    return {
      attendance: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  /**
   * Get attendance by batch with pagination
   * @param {number} batch_id - Batch ID
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @returns {Promise<{attendance: Array, total: number}>}
   */
  static async findByBatchIdPaginated(batch_id, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countQuery = 'SELECT COUNT(*) FROM attendance WHERE batch_id = $1';
    const dataQuery = `
      SELECT a.*, s.name as student_name, s.id as student_id
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      WHERE a.batch_id = $1
      ORDER BY a.date DESC, s.name ASC
      LIMIT $2 OFFSET $3
    `;

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, [batch_id]),
      pool.query(dataQuery, [batch_id, limit, offset]),
    ]);

    return {
      attendance: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  static async getAttendanceHistoryByBatch(batch_id, limit = 30) {
    const query = `
      SELECT 
        a.date,
        COUNT(*) as total_students,
        COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_count,
        COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_count
      FROM attendance a
      WHERE a.batch_id = $1
      GROUP BY a.date
      ORDER BY a.date DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [batch_id, limit]);
    return result.rows;
  }

  static async update(id, updateData) {
    const { batch_id, student_id, date, status } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (batch_id !== undefined) {
      fields.push(`batch_id = $${paramCount++}`);
      values.push(batch_id);
    }
    if (student_id !== undefined) {
      fields.push(`student_id = $${paramCount++}`);
      values.push(student_id);
    }
    if (date !== undefined) {
      fields.push(`date = $${paramCount++}`);
      values.push(date);
    }
    if (status !== undefined) {
      fields.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const query = `
      UPDATE attendance 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM attendance WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = Attendance;


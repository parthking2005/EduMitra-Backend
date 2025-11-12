const pool = require('../config/database');

class Student {
  static async create(studentData) {
    const {
      name,
      parent_name,
      parent_phone,
      email,
      phone,
      standard,
      batch_id,
      fee_amount,
      fee_due_date,
      joining_date,
    } = studentData;

    const query = `
      INSERT INTO students (name, parent_name, parent_phone, email, phone, standard, batch_id, fee_amount, fee_due_date, joining_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const result = await pool.query(query, [
      name,
      parent_name,
      parent_phone,
      email,
      phone || null,
      standard || null,
      batch_id,
      fee_amount,
      fee_due_date,
      joining_date,
    ]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM students WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByBatchId(batch_id) {
    const query = 'SELECT * FROM students WHERE batch_id = $1 ORDER BY created_at DESC';
    const result = await pool.query(query, [batch_id]);
    return result.rows;
  }

  static async update(id, updateData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const allowedFields = [
      'name',
      'parent_name',
      'parent_phone',
      'email',
      'phone',
      'standard',
      'batch_id',
      'fee_amount',
      'fee_due_date',
      'joining_date',
    ];

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        fields.push(`${field} = $${paramCount++}`);
        values.push(updateData[field]);
      }
    });

    if (fields.length === 0) {
      return await this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE students 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM students WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getAll() {
    const query = 'SELECT * FROM students ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  /**
   * Get all students with pagination
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @param {number|null} batchId - Optional batch ID filter
   * @returns {Promise<{students: Array, total: number}>}
   */
  static async getAllPaginated(page = 1, limit = 10, batchId = null) {
    const offset = (page - 1) * limit;
    let countQuery = 'SELECT COUNT(*) FROM students';
    let dataQuery = 'SELECT * FROM students';
    const params = [];
    let paramCount = 1;

    if (batchId) {
      countQuery += ' WHERE batch_id = $1';
      dataQuery += ' WHERE batch_id = $1';
      params.push(batchId);
      paramCount++;
    }

    dataQuery += ' ORDER BY created_at DESC';
    dataQuery += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, batchId ? [batchId] : []),
      pool.query(dataQuery, params),
    ]);

    return {
      students: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }

  /**
   * Get students by batch with pagination
   * @param {number} batch_id - Batch ID
   * @param {number} page - Page number (1-indexed)
   * @param {number} limit - Number of items per page
   * @returns {Promise<{students: Array, total: number}>}
   */
  static async findByBatchIdPaginated(batch_id, page = 1, limit = 10) {
    const offset = (page - 1) * limit;

    const countQuery = 'SELECT COUNT(*) FROM students WHERE batch_id = $1';
    const dataQuery = `
      SELECT * FROM students 
      WHERE batch_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3
    `;

    const [countResult, dataResult] = await Promise.all([
      pool.query(countQuery, [batch_id]),
      pool.query(dataQuery, [batch_id, limit, offset]),
    ]);

    return {
      students: dataResult.rows,
      total: parseInt(countResult.rows[0].count, 10),
    };
  }
}

module.exports = Student;


const pool = require('../config/database');

class Fee {
  static async create(feeData) {
    const { student_id, amount, due_date, paid_on, status, semester, last_reminded_at } = feeData;

    const query = `
      INSERT INTO fees (student_id, amount, due_date, paid_on, status, semester, last_reminded_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await pool.query(query, [student_id, amount, due_date, paid_on || null, status, semester || null, last_reminded_at || null]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM fees WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByStudentId(student_id) {
    const query = 'SELECT * FROM fees WHERE student_id = $1 ORDER BY due_date DESC';
    const result = await pool.query(query, [student_id]);
    return result.rows;
  }

  static async update(id, updateData) {
    const { student_id, amount, due_date, paid_on, status, semester, last_reminded_at } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (student_id !== undefined) {
      fields.push(`student_id = $${paramCount++}`);
      values.push(student_id);
    }
    if (amount !== undefined) {
      fields.push(`amount = $${paramCount++}`);
      values.push(amount);
    }
    if (due_date !== undefined) {
      fields.push(`due_date = $${paramCount++}`);
      values.push(due_date);
    }
    if (paid_on !== undefined) {
      fields.push(`paid_on = $${paramCount++}`);
      values.push(paid_on);
    }
    if (status !== undefined) {
      fields.push(`status = $${paramCount++}`);
      values.push(status);
    }
    if (semester !== undefined) {
      fields.push(`semester = $${paramCount++}`);
      values.push(semester);
    }
    if (last_reminded_at !== undefined) {
      fields.push(`last_reminded_at = $${paramCount++}`);
      values.push(last_reminded_at);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE fees 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async getFeeSummaryByStudent(student_id) {
    const query = `
      SELECT 
        COUNT(*) as total_fees,
        SUM(amount) as total_amount,
        SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) as paid_amount,
        SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount,
        SUM(CASE WHEN status = 'overdue' THEN amount ELSE 0 END) as overdue_amount,
        semester
      FROM fees
      WHERE student_id = $1
      GROUP BY semester
      ORDER BY semester
    `;
    const result = await pool.query(query, [student_id]);
    return result.rows;
  }

  static async getPendingFeesByStudent(student_id) {
    const query = `
      SELECT * FROM fees
      WHERE student_id = $1 AND status IN ('pending', 'overdue')
      ORDER BY due_date ASC
    `;
    const result = await pool.query(query, [student_id]);
    return result.rows;
  }

  static async delete(id) {
    const query = 'DELETE FROM fees WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getAll() {
    const query = `
      SELECT f.*, s.name as student_name, s.parent_phone, s.batch_id, b.name as batch_name
      FROM fees f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN batches b ON s.batch_id = b.id
      ORDER BY f.due_date DESC, f.created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  static async getPending() {
    const query = `
      SELECT f.*, s.name as student_name, s.parent_phone, s.batch_id, b.name as batch_name
      FROM fees f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN batches b ON s.batch_id = b.id
      WHERE f.status = 'pending' OR f.status = 'overdue'
      ORDER BY f.due_date ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = Fee;


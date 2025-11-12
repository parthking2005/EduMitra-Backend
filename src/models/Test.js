const pool = require('../config/database');

class Test {
  static async create(testData) {
    const { batch_id, title, date, total_marks } = testData;

    const query = `
      INSERT INTO tests (batch_id, title, date, total_marks)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await pool.query(query, [batch_id, title, date, total_marks]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM tests WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByBatchId(batch_id) {
    const query = 'SELECT * FROM tests WHERE batch_id = $1 ORDER BY date DESC';
    const result = await pool.query(query, [batch_id]);
    return result.rows;
  }

  static async update(id, updateData) {
    const { batch_id, title, date, total_marks } = updateData;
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
    if (date !== undefined) {
      fields.push(`date = $${paramCount++}`);
      values.push(date);
    }
    if (total_marks !== undefined) {
      fields.push(`total_marks = $${paramCount++}`);
      values.push(total_marks);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const query = `
      UPDATE tests 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM tests WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = Test;


const pool = require('../config/database');

class FeeStructure {
  static async create(feeStructureData) {
    const { standard, amount, semester, description, is_active } = feeStructureData;

    const query = `
      INSERT INTO fee_structure (standard, amount, semester, description, is_active)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await pool.query(query, [standard, amount, semester, description || null, is_active !== false]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM fee_structure WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByStandard(standard) {
    const query = 'SELECT * FROM fee_structure WHERE standard = $1 AND is_active = true ORDER BY semester';
    const result = await pool.query(query, [standard]);
    return result.rows;
  }

  static async findByStandardAndSemester(standard, semester, includeInactive = false) {
    let query = 'SELECT * FROM fee_structure WHERE standard = $1 AND semester = $2';
    if (!includeInactive) {
      query += ' AND is_active = true';
    }
    const result = await pool.query(query, [standard, semester]);
    return result.rows[0];
  }

  static async getAll() {
    const query = 'SELECT * FROM fee_structure ORDER BY standard, semester';
    const result = await pool.query(query);
    return result.rows;
  }

  static async getActive() {
    const query = 'SELECT * FROM fee_structure WHERE is_active = true ORDER BY standard, semester';
    const result = await pool.query(query);
    return result.rows;
  }

  static async update(id, updateData) {
    const { standard, amount, semester, description, is_active } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (standard !== undefined) {
      fields.push(`standard = $${paramCount++}`);
      values.push(standard);
    }
    if (amount !== undefined) {
      fields.push(`amount = $${paramCount++}`);
      values.push(amount);
    }
    if (semester !== undefined) {
      fields.push(`semester = $${paramCount++}`);
      values.push(semester);
    }
    if (description !== undefined) {
      fields.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (is_active !== undefined) {
      fields.push(`is_active = $${paramCount++}`);
      values.push(is_active);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE fee_structure 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM fee_structure WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = FeeStructure;


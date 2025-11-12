const pool = require('../config/database');

class TestResult {
  static async create(testResultData) {
    const { test_id, student_id, marks_obtained } = testResultData;

    const query = `
      INSERT INTO test_results (test_id, student_id, marks_obtained)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const result = await pool.query(query, [test_id, student_id, marks_obtained]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM test_results WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByStudentId(student_id) {
    const query = 'SELECT * FROM test_results WHERE student_id = $1 ORDER BY id DESC';
    const result = await pool.query(query, [student_id]);
    return result.rows;
  }

  static async findByTestId(test_id) {
    const query = 'SELECT * FROM test_results WHERE test_id = $1 ORDER BY marks_obtained DESC';
    const result = await pool.query(query, [test_id]);
    return result.rows;
  }

  static async update(id, updateData) {
    const { test_id, student_id, marks_obtained } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (test_id !== undefined) {
      fields.push(`test_id = $${paramCount++}`);
      values.push(test_id);
    }
    if (student_id !== undefined) {
      fields.push(`student_id = $${paramCount++}`);
      values.push(student_id);
    }
    if (marks_obtained !== undefined) {
      fields.push(`marks_obtained = $${paramCount++}`);
      values.push(marks_obtained);
    }

    if (fields.length === 0) {
      return await this.findById(id);
    }

    values.push(id);

    const query = `
      UPDATE test_results 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async delete(id) {
    const query = 'DELETE FROM test_results WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = TestResult;


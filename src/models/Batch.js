const pool = require('../config/database');

class Batch {
  static async create(batchData) {
    const { name, teacher_name, user_id, start_time, end_time, days_of_week, standard, teacher_ids } = batchData;
    
    const query = `
      INSERT INTO batches (name, teacher_name, user_id, start_time, end_time, days_of_week, standard)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await pool.query(query, [name, teacher_name, user_id, start_time, end_time, days_of_week, standard || null]);
    const batch = result.rows[0];

    // Handle multiple teachers if provided
    if (teacher_ids && Array.isArray(teacher_ids) && teacher_ids.length > 0) {
      await this.assignTeachers(batch.id, teacher_ids);
    }

    // Return batch with teachers
    return await this.findById(batch.id);
  }

  static async assignTeachers(batchId, teacherIds) {
    // First, remove existing teacher assignments for this batch
    await pool.query('DELETE FROM batch_teachers WHERE batch_id = $1', [batchId]);

    // Then, insert new teacher assignments
    if (teacherIds && teacherIds.length > 0) {
      const values = teacherIds.map((teacherId, index) => `($1, $${index + 2})`).join(', ');
      const params = [batchId, ...teacherIds];
      const query = `
        INSERT INTO batch_teachers (batch_id, teacher_id)
        VALUES ${values}
        ON CONFLICT (batch_id, teacher_id) DO NOTHING
      `;
      await pool.query(query, params);
    }
  }

  static async getTeachers(batchId) {
    const query = `
      SELECT u.id, u.name, u.email, u.phone, u.standard, u.subjects
      FROM batch_teachers bt
      JOIN users u ON bt.teacher_id = u.id
      WHERE bt.batch_id = $1 AND u.role = 'teacher'
      ORDER BY u.name
    `;
    const result = await pool.query(query, [batchId]);
    return result.rows;
  }

  static async findById(id) {
    const query = `
      SELECT b.*, u.name as teacher_name_from_user,
        COALESCE((
          SELECT COUNT(*)::integer
          FROM students s
          WHERE s.batch_id = b.id
        ), 0) as student_count
      FROM batches b
      LEFT JOIN users u ON b.user_id = u.id
      WHERE b.id = $1
    `;
    const result = await pool.query(query, [id]);
    if (result.rows[0]) {
      const batch = {
        ...result.rows[0],
        teacher_name: result.rows[0].teacher_name_from_user || result.rows[0].teacher_name || null,
        student_count: parseInt(result.rows[0].student_count) || 0
      };
      // Get all teachers assigned to this batch
      batch.teachers = await this.getTeachers(id);
      return batch;
    }
    return null;
  }

  static async findByUserId(user_id) {
    // Get batches where user is assigned as primary teacher OR in batch_teachers
    const query = `
      SELECT DISTINCT b.*, u.name as teacher_name_from_user,
        COALESCE((
          SELECT COUNT(*)::integer
          FROM students s
          WHERE s.batch_id = b.id
        ), 0) as student_count
      FROM batches b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN batch_teachers bt ON b.id = bt.batch_id
      WHERE b.user_id = $1 OR bt.teacher_id = $1
      ORDER BY b.created_at DESC
    `;
    const result = await pool.query(query, [user_id]);
    const batches = result.rows.map(row => ({
      ...row,
      teacher_name: row.teacher_name_from_user || row.teacher_name || null,
      student_count: parseInt(row.student_count) || 0
    }));
    
    // Get teachers for each batch
    for (const batch of batches) {
      batch.teachers = await this.getTeachers(batch.id);
    }
    
    return batches;
  }

  static async update(id, updateData) {
    const { name, teacher_name, user_id, start_time, end_time, days_of_week, standard, teacher_ids } = updateData;
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      fields.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (teacher_name !== undefined) {
      fields.push(`teacher_name = $${paramCount++}`);
      values.push(teacher_name);
    }
    if (user_id !== undefined) {
      fields.push(`user_id = $${paramCount++}`);
      values.push(user_id);
    }
    if (start_time !== undefined) {
      fields.push(`start_time = $${paramCount++}`);
      values.push(start_time);
    }
    if (end_time !== undefined) {
      fields.push(`end_time = $${paramCount++}`);
      values.push(end_time);
    }
    if (days_of_week !== undefined) {
      fields.push(`days_of_week = $${paramCount++}`);
      values.push(Array.isArray(days_of_week) ? days_of_week : null);
    }
    if (standard !== undefined) {
      fields.push(`standard = $${paramCount++}`);
      values.push(standard || null);
    }

    // Update teachers if provided
    if (teacher_ids !== undefined) {
      await this.assignTeachers(id, teacher_ids);
    }

    if (fields.length === 0 && teacher_ids === undefined) {
      return await this.findById(id);
    }

    if (fields.length > 0) {
      fields.push(`updated_at = NOW()`);
      values.push(id);

      const query = `
        UPDATE batches 
        SET ${fields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *
      `;

      await pool.query(query, values);
    }

    // Return batch with teachers
    return await this.findById(id);
  }

  static async delete(id) {
    const query = 'DELETE FROM batches WHERE id = $1 RETURNING id';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async getAll() {
    const query = `
      SELECT b.*, u.name as teacher_name_from_user,
        COALESCE((
          SELECT COUNT(*)::integer
          FROM students s
          WHERE s.batch_id = b.id
        ), 0) as student_count
      FROM batches b
      LEFT JOIN users u ON b.user_id = u.id
      ORDER BY b.created_at DESC
    `;
    const result = await pool.query(query);
    const batches = result.rows.map(row => ({
      ...row,
      teacher_name: row.teacher_name_from_user || row.teacher_name || null,
      student_count: parseInt(row.student_count) || 0
    }));
    
    // Get teachers for each batch
    for (const batch of batches) {
      batch.teachers = await this.getTeachers(batch.id);
    }
    
    return batches;
  }
}

module.exports = Batch;


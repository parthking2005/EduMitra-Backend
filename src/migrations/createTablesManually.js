const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function createTablesManually() {
  const client = await pool.connect();
  
  try {
    console.log('Creating tables manually...');
    
    // Read the manual creation SQL file
    const sqlFile = path.join(__dirname, 'create_tables_manually.sql');
    const sql = fs.readFileSync(sqlFile, 'utf8');
    
    // Execute the SQL
    await client.query(sql);
    
    console.log('✓ All tables created successfully!');
    console.log('\nTables created:');
    console.log('  - meta.migrations');
    console.log('  - public.users');
    console.log('  - public.batches');
    console.log('  - public.students');
    console.log('  - public.attendance');
    console.log('  - public.fees');
    console.log('  - public.tests');
    console.log('  - public.test_results');
    console.log('  - public.homework_announcements');
    console.log('  - public.student_summary (view)');
    console.log('\nAll indexes created successfully!');
    
  } catch (error) {
    console.error('✗ Error creating tables:', error.message);
    if (error.code === '42501') {
      console.error('\nPermission denied! You may need to:');
      console.error('1. Run as database superuser, or');
      console.error('2. Grant permissions first using grant_permissions.sql');
    }
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the manual table creation
createTablesManually()
  .then(() => {
    console.log('\n✓ Manual table creation completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Manual table creation failed:', error.message);
    process.exit(1);
  });


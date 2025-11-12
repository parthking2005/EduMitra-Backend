const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

const migrationsDir = path.join(__dirname);

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    // Ensure migrations table exists BEFORE starting transaction
    // This needs to be done outside transaction to avoid abort issues
    try {
      await client.query(`
        CREATE SCHEMA IF NOT EXISTS meta;
      `);
    } catch (err) {
      // Schema might already exist, that's fine
    }

    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS meta.migrations (
          version text NOT NULL PRIMARY KEY,
          name text,
          applied_at timestamp with time zone DEFAULT now() NOT NULL
        );
      `);
    } catch (err) {
      // Table might already exist, that's fine
      console.log('Migrations table already exists or created');
    }

    // Get list of migration files (exclude helper files)
    const files = fs.readdirSync(migrationsDir)
      .filter(file => {
        // Only include files that match the migration pattern: number_description.sql
        // Exclude helper files like grant_permissions.sql
        return file.endsWith('.sql') && 
               file !== 'runMigrations.js' && 
               !file.includes('grant_permissions') &&
               /^\d+_.*\.sql$/.test(file);
      })
      .sort();

    console.log(`Found ${files.length} migration file(s)`);

    for (const file of files) {
      const version = file.split('_')[0];
      const name = file.replace('.sql', '');

      // Check if migration already applied (outside transaction)
      let checkResult;
      try {
        checkResult = await client.query(
          'SELECT version FROM meta.migrations WHERE version = $1',
          [version]
        );
      } catch (err) {
        // If table doesn't exist yet, continue with migration
        checkResult = { rows: [] };
      }

      if (checkResult.rows.length > 0) {
        console.log(`Migration ${version} (${name}) already applied, skipping...`);
        continue;
      }

      // Read migration SQL
      const migrationSQL = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      
      // Try to create vector extension first (outside transaction, requires superuser)
      let hasVectorExtension = false;
      if (migrationSQL.includes('CREATE EXTENSION') && migrationSQL.includes('vector')) {
        try {
          await client.query('CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;');
          console.log('  ✓ Vector extension created (or already exists)');
          hasVectorExtension = true;
        } catch (extError) {
          if (extError.code === '42501' || extError.message.includes('permission denied')) {
            console.log('  ⚠ Warning: Vector extension requires superuser privileges. Skipping...');
            console.log('  ⚠ Note: Embeddings table will not be created without vector extension.');
            hasVectorExtension = false;
          } else if (extError.message.includes('already exists')) {
            console.log('  ✓ Vector extension already exists');
            hasVectorExtension = true;
          } else {
            console.log(`  ⚠ Warning: Could not create vector extension: ${extError.message}`);
            hasVectorExtension = false;
          }
        }
      }

      // Start transaction for the rest of the migration
      await client.query('BEGIN');

      try {
        console.log(`Running migration ${version} (${name})...`);
        
        // Prepare SQL - remove vector extension and embeddings table if needed
        let sqlToExecute = migrationSQL;
        
        // Remove vector extension line (already handled above)
        sqlToExecute = sqlToExecute.replace(/CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;?\s*/gi, '');
        
        // Remove embeddings table if vector extension is not available
        if (!hasVectorExtension) {
          // Remove embeddings table using line-by-line approach
          const lines = sqlToExecute.split('\n');
          const filteredLines = [];
          let skipEmbeddings = false;
          let parenCount = 0;
          
          for (const line of lines) {
            // Check if this is the start of embeddings table
            if (line.includes('CREATE TABLE') && line.includes('meta.embeddings')) {
              skipEmbeddings = true;
              parenCount = (line.match(/\(/g) || []).length - (line.match(/\)/g) || []).length;
              continue; // Skip this line
            }
            
            // Skip comment line for embeddings table
            if (line.includes('-- Create embeddings table')) {
              continue;
            }
            
            // If we're inside embeddings table definition, track parentheses
            if (skipEmbeddings) {
              parenCount += (line.match(/\(/g) || []).length - (line.match(/\)/g) || []).length;
              // If we've closed all parentheses and hit a semicolon, we're done
              if (parenCount <= 0 && line.trim().endsWith(';')) {
                skipEmbeddings = false;
              }
              continue; // Skip this line
            }
            
            filteredLines.push(line);
          }
          
          sqlToExecute = filteredLines.join('\n');
          console.log('  ⚠ Skipping embeddings table (vector extension not available)');
        }
        
        // Execute the migration
        try {
          await client.query(sqlToExecute);
        } catch (queryError) {
          // Provide helpful error message for permission issues
          if (queryError.code === '42501') {
            console.error('\n✗ Permission denied error!');
            console.error('Your database user does not have sufficient privileges.');
            console.error('\nTo fix this, run the following SQL as a superuser:');
            console.error(`  GRANT ALL PRIVILEGES ON DATABASE ${process.env.DB_NAME || 'edumitra'} TO ${process.env.DB_USER || 'postgres'};`);
            console.error(`  GRANT ALL ON SCHEMA public TO ${process.env.DB_USER || 'postgres'};`);
            console.error(`  GRANT ALL ON SCHEMA meta TO ${process.env.DB_USER || 'postgres'};`);
            console.error('\nOr connect to PostgreSQL as a superuser and run the migration.');
          }
          throw queryError;
        }

        // Record migration
        await client.query(
          'INSERT INTO meta.migrations (version, name) VALUES ($1, $2)',
          [version, name]
        );

        await client.query('COMMIT');
        console.log(`✓ Migration ${version} (${name}) completed successfully`);
      } catch (migrationError) {
        await client.query('ROLLBACK');
        console.error(`\n✗ Migration ${version} (${name}) failed:`, migrationError.message);
        if (migrationError.code !== '42501') {
          throw migrationError;
        } else {
          // For permission errors, provide instructions and exit gracefully
          process.exit(1);
        }
      }
    }

    console.log('\nAll migrations completed successfully!');
  } catch (error) {
    console.error('Migration process failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run migrations
runMigrations()
  .then(() => {
    console.log('Migration process finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration process failed:', error);
    process.exit(1);
  });


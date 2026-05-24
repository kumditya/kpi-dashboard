const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up KPI Dashboard Database...\n');

// Database connection details
const DB_HOST = 'localhost';
const DB_PORT = '5432';
const DB_NAME = 'kpi_dashboard';
const DB_USER = 'kpi_user';
const DB_PASSWORD = 'kpi_password_dev';

// Set environment variable for password
process.env.PGPASSWORD = DB_PASSWORD;

const schemaFile = path.join(__dirname, '..', 'database', 'schema.sql');
const seedFile = path.join(__dirname, '..', 'database', 'seed_data.sql');

// Check if files exist
if (!fs.existsSync(schemaFile)) {
  console.error('❌ Schema file not found:', schemaFile);
  process.exit(1);
}

if (!fs.existsSync(seedFile)) {
  console.error('❌ Seed data file not found:', seedFile);
  process.exit(1);
}

try {
  console.log('📋 Step 1: Creating database schema...');
  
  // Read and execute schema file using Node.js pg client
  const { Pool } = require('pg');
  const pool = new Pool({
    host: DB_HOST,
    port: DB_PORT,
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD
  });

  async function setupDatabase() {
    const client = await pool.connect();
    
    try {
      // Read schema file
      console.log('   Reading schema.sql...');
      const schemaSQL = fs.readFileSync(schemaFile, 'utf8');
      
      // Execute schema
      console.log('   Executing schema...');
      await client.query(schemaSQL);
      console.log('   ✅ Schema created successfully!\n');
      
      // Read seed data file
      console.log('📋 Step 2: Loading seed data...');
      console.log('   Reading seed_data.sql...');
      const seedSQL = fs.readFileSync(seedFile, 'utf8');
      
      // Execute seed data
      console.log('   Executing seed data...');
      await client.query(seedSQL);
      console.log('   ✅ Seed data loaded successfully!\n');
      
      // Verify data
      console.log('📋 Step 3: Verifying installation...');
      const deptResult = await client.query('SELECT COUNT(*) FROM departments');
      const userResult = await client.query('SELECT COUNT(*) FROM users');
      const orderResult = await client.query('SELECT COUNT(*) FROM orders');
      
      console.log('   ✅ Departments:', deptResult.rows[0].count);
      console.log('   ✅ Users:', userResult.rows[0].count);
      console.log('   ✅ Orders:', orderResult.rows[0].count);
      
      // Display user credentials
      console.log('\n' + '='.repeat(60));
      console.log('🎉 DATABASE SETUP COMPLETE!');
      console.log('='.repeat(60));
      console.log('\n📝 DEFAULT USER CREDENTIALS:\n');
      console.log('Admin User:');
      console.log('  Username: admin');
      console.log('  Password: Password123!');
      console.log('  Email: admin@company.com');
      console.log('  Role: ADMIN\n');
      
      console.log('Other Test Users:');
      console.log('  Username: john.admin (ADMIN)');
      console.log('  Username: sarah.manager (MANAGER)');
      console.log('  Username: mike.manager (MANAGER)');
      console.log('  Username: alice.dept (DEPARTMENT_HEAD)');
      console.log('  Username: viewer1 (VIEWER)');
      console.log('  Password for all: Password123!\n');
      
      console.log('🌐 Frontend URL: http://localhost:3001');
      console.log('🔌 Backend API: http://localhost:3000/api/v1');
      console.log('\n⚠️  Please change default passwords after first login!\n');
      console.log('='.repeat(60));
      
    } catch (error) {
      console.error('❌ Error during setup:', error.message);
      throw error;
    } finally {
      client.release();
      await pool.end();
    }
  }

  setupDatabase()
    .then(() => {
      console.log('\n✅ Setup completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Setup failed:', error);
      process.exit(1);
    });

} catch (error) {
  console.error('❌ Fatal error:', error.message);
  process.exit(1);
}

// Made with Bob

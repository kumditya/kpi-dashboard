const { Pool } = require('pg');
const bcrypt = require('bcrypt');

// Database configuration from .env
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'kpi_dashboard',
  user: 'kpi_user',
  password: 'kpi_password_dev'
});

async function createAdminUser() {
  const client = await pool.connect();
  
  try {
    // Admin credentials
    const username = 'admin';
    const password = 'Admin@123';
    const email = 'admin@example.com';
    const fullName = 'System Administrator';
    const role = 'ADMIN';
    
    // Hash the password with bcrypt (12 rounds as per config)
    const passwordHash = await bcrypt.hash(password, 12);
    
    // Insert the admin user
    const query = `
      INSERT INTO users (
        user_id,
        username,
        email,
        password_hash,
        full_name,
        role,
        is_active,
        failed_login_attempts,
        mfa_enabled,
        created_at,
        updated_at
      ) VALUES (
        gen_random_uuid(),
        $1,
        $2,
        $3,
        $4,
        $5,
        true,
        0,
        false,
        NOW(),
        NOW()
      )
      ON CONFLICT (username) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        updated_at = NOW()
      RETURNING user_id, username, email, role, created_at;
    `;
    
    const result = await client.query(query, [
      username,
      email,
      passwordHash,
      fullName,
      role
    ]);
    
    console.log('\n✅ Admin user created successfully!\n');
    console.log('Login Credentials:');
    console.log('==================');
    console.log('Username:', username);
    console.log('Password:', password);
    console.log('Email:', email);
    console.log('Role:', role);
    console.log('\nUser Details:');
    console.log(result.rows[0]);
    console.log('\n⚠️  Please change the password after first login!\n');
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the script
createAdminUser()
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });

// Made with Bob

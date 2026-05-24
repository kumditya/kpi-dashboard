-- Create default admin user
-- Username: admin
-- Password: Admin@123
-- Password hash generated with bcrypt rounds=12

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
    'admin',
    'admin@example.com',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIq.Xrm3hG',
    'System Administrator',
    'admin',
    true,
    0,
    false,
    NOW(),
    NOW()
) ON CONFLICT (username) DO NOTHING;

-- Verify the user was created
SELECT user_id, username, email, role, is_active, created_at 
FROM users 
WHERE username = 'admin';

-- Made with Bob

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../config/database';
import config from '../config';
import logger from '../utils/logger';
import { User, UserRole, JWTPayload, LoginRequest, LoginResponse } from '../types';

const SALT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 30;

export class AuthService {
  /**
   * Authenticate user with username and password
   */
  async login(credentials: LoginRequest, ipAddress?: string, userAgent?: string): Promise<LoginResponse> {
    const { username, password } = credentials;

    // Find user by username or email
    const userResult = await pool.query(
      `SELECT * FROM users WHERE (username = $1 OR email = $1) AND is_active = true`,
      [username]
    );

    if (userResult.rows.length === 0) {
      logger.warn('Login attempt with invalid username', { username, ipAddress });
      throw new Error('Invalid credentials');
    }

    const user: User = userResult.rows[0];

    // Check if account is locked
    if (user.account_locked_until && new Date(user.account_locked_until) > new Date()) {
      logger.warn('Login attempt on locked account', { user_id: user.user_id, ipAddress });
      throw new Error('Account is locked. Please try again later.');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      // Increment failed login attempts
      await this.handleFailedLogin(user.user_id);
      logger.warn('Failed login attempt', { user_id: user.user_id, ipAddress });
      throw new Error('Invalid credentials');
    }

    // Reset failed login attempts on successful login
    await this.resetFailedLoginAttempts(user.user_id);

    // Update last login timestamp
    await pool.query(
      `UPDATE users SET last_login_at = NOW() WHERE user_id = $1`,
      [user.user_id]
    );

    // Generate tokens
    const token = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // Store session
    await this.createSession(user.user_id, refreshToken, ipAddress, userAgent);

    logger.info('User logged in successfully', { user_id: user.user_id, username: user.username });

    return {
      token,
      refreshToken,
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        department_id: user.department_id,
      },
    };
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<{ token: string; refreshToken: string }> {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as JWTPayload;

      // Check if session exists and is valid
      const sessionResult = await pool.query(
        `SELECT * FROM user_sessions 
         WHERE user_id = $1 AND expires_at > NOW()
         ORDER BY created_at DESC LIMIT 1`,
        [decoded.user_id]
      );

      if (sessionResult.rows.length === 0) {
        throw new Error('Invalid or expired refresh token');
      }

      // Get user details
      const userResult = await pool.query(
        `SELECT * FROM users WHERE user_id = $1 AND is_active = true`,
        [decoded.user_id]
      );

      if (userResult.rows.length === 0) {
        throw new Error('User not found or inactive');
      }

      const user: User = userResult.rows[0];

      // Generate new tokens
      const newToken = this.generateAccessToken(user);
      const newRefreshToken = this.generateRefreshToken(user);

      // Update session
      await pool.query(
        `UPDATE user_sessions 
         SET token_hash = $1, expires_at = $2, last_activity_at = NOW()
         WHERE user_id = $3`,
        [await this.hashToken(newRefreshToken), this.getRefreshTokenExpiry(), user.user_id]
      );

      logger.info('Token refreshed successfully', { user_id: user.user_id });

      return {
        token: newToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      logger.error('Token refresh failed', { error });
      throw new Error('Invalid or expired refresh token');
    }
  }

  /**
   * Logout user and invalidate session
   */
  async logout(userId: string): Promise<void> {
    await pool.query(
      `DELETE FROM user_sessions WHERE user_id = $1`,
      [userId]
    );
    logger.info('User logged out', { user_id: userId });
  }

  /**
   * Register new user
   */
  async register(userData: {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    role?: UserRole;
    department_id?: string;
  }): Promise<User> {
    const { username, email, password, full_name, role = UserRole.VIEWER, department_id } = userData;

    // Check if username or email already exists
    const existingUser = await pool.query(
      `SELECT user_id FROM users WHERE username = $1 OR email = $2`,
      [username, email]
    );

    if (existingUser.rows.length > 0) {
      throw new Error('Username or email already exists');
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (
        user_id, username, email, password_hash, full_name, role, department_id,
        is_active, failed_login_attempts, mfa_enabled, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, true, 0, false, NOW(), NOW())
      RETURNING *`,
      [uuidv4(), username, email, password_hash, full_name, role, department_id]
    );

    logger.info('New user registered', { user_id: result.rows[0].user_id, username });

    return result.rows[0];
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    // Get user
    const userResult = await pool.query(
      `SELECT password_hash FROM users WHERE user_id = $1`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    // Verify old password
    const isOldPasswordValid = await bcrypt.compare(oldPassword, userResult.rows[0].password_hash);
    if (!isOldPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    // Update password
    await pool.query(
      `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE user_id = $2`,
      [newPasswordHash, userId]
    );

    // Invalidate all sessions
    await pool.query(`DELETE FROM user_sessions WHERE user_id = $1`, [userId]);

    logger.info('Password changed successfully', { user_id: userId });
  }

  /**
   * Verify JWT token
   */
  verifyAccessToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as JWTPayload;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Generate access token
   */
  private generateAccessToken(user: User): string {
    const payload: JWTPayload = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
    };

    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as string,
    } as jwt.SignOptions);
  }

  /**
   * Generate refresh token
   */
  private generateRefreshToken(user: User): string {
    const payload: JWTPayload = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
    };

    return jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn as string,
    } as jwt.SignOptions);
  }

  /**
   * Create user session
   */
  private async createSession(
    userId: string,
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    const tokenHash = await this.hashToken(refreshToken);
    const expiresAt = this.getRefreshTokenExpiry();

    await pool.query(
      `INSERT INTO user_sessions (
        session_id, user_id, token_hash, ip_address, user_agent, expires_at, created_at, last_activity_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [uuidv4(), userId, tokenHash, ipAddress, userAgent, expiresAt]
    );
  }

  /**
   * Hash token for storage
   */
  private async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, 10);
  }

  /**
   * Get refresh token expiry date
   */
  private getRefreshTokenExpiry(): Date {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30); // 30 days
    return expiryDate;
  }

  /**
   * Handle failed login attempt
   */
  private async handleFailedLogin(userId: string): Promise<void> {
    const result = await pool.query(
      `UPDATE users 
       SET failed_login_attempts = failed_login_attempts + 1,
           account_locked_until = CASE 
             WHEN failed_login_attempts + 1 >= $1 
             THEN NOW() + INTERVAL '${LOCKOUT_DURATION_MINUTES} minutes'
             ELSE NULL
           END,
           updated_at = NOW()
       WHERE user_id = $2
       RETURNING failed_login_attempts`,
      [MAX_FAILED_ATTEMPTS, userId]
    );

    if (result.rows[0].failed_login_attempts >= MAX_FAILED_ATTEMPTS) {
      logger.warn('Account locked due to too many failed attempts', { user_id: userId });
    }
  }

  /**
   * Reset failed login attempts
   */
  private async resetFailedLoginAttempts(userId: string): Promise<void> {
    await pool.query(
      `UPDATE users 
       SET failed_login_attempts = 0, account_locked_until = NULL, updated_at = NOW()
       WHERE user_id = $1`,
      [userId]
    );
  }
}

export const authService = new AuthService();

// Made with Bob
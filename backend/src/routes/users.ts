import { Router, Request, Response } from 'express';
import { authService } from '../services/authService';
import { pool } from '../config/database';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, sendPaginated, errors } from '../utils/response';
import { UserRole } from '../types';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Validation schemas
const createUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  full_name: Joi.string().optional(),
  role: Joi.string().valid('ADMIN', 'MANAGER', 'DEPARTMENT_HEAD', 'VIEWER').required(),
  department_id: Joi.string().optional(),
});

const updateUserSchema = Joi.object({
  email: Joi.string().email().optional(),
  full_name: Joi.string().optional(),
  role: Joi.string().valid('ADMIN', 'MANAGER', 'DEPARTMENT_HEAD', 'VIEWER').optional(),
  department_id: Joi.string().optional(),
  is_active: Joi.boolean().optional(),
}).min(1);

/**
 * @route   GET /api/v1/users
 * @desc    Get all users
 * @access  Private (Admin, Manager)
 */
router.get(
  '/',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    try {
      // Get total count
      const countResult = await pool.query('SELECT COUNT(*) as total FROM users');
      const total = parseInt(countResult.rows[0].total);

      // Get users
      const result = await pool.query(
        `SELECT user_id, username, email, full_name, role, department_id, is_active, 
                last_login_at, failed_login_attempts, mfa_enabled, created_at, updated_at
         FROM users
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      logger.info('Users retrieved', { count: result.rows.length, total });

      sendPaginated(res, result.rows, page, limit, total);
    } catch (error: any) {
      logger.error('Failed to retrieve users', { error: error.message });
      errors.internalError(res, 'Failed to retrieve users');
    }
  })
);

/**
 * @route   GET /api/v1/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin, Manager, or own profile)
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.params.id;

    // Users can view their own profile, admins and managers can view all
    if (
      req.user?.user_id !== userId &&
      req.user?.role !== UserRole.ADMIN &&
      req.user?.role !== UserRole.MANAGER
    ) {
      errors.forbidden(res, 'Access denied');
      return;
    }

    try {
      const result = await pool.query(
        `SELECT user_id, username, email, full_name, role, department_id, is_active,
                last_login_at, failed_login_attempts, mfa_enabled, created_at, updated_at
         FROM users
         WHERE user_id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `User ${userId} not found`);
        return;
      }

      logger.info('User retrieved', { user_id: userId });

      success(res, result.rows[0], 'User retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve user', { user_id: userId, error: error.message });
      errors.internalError(res, 'Failed to retrieve user');
    }
  })
);

/**
 * @route   POST /api/v1/users
 * @desc    Create new user
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize(UserRole.ADMIN),
  validate(createUserSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userData = req.body;

    try {
      const user = await authService.register(userData);

      // Remove password hash from response
      const { password_hash, ...userWithoutPassword } = user;

      logger.info('User created by admin', {
        user_id: user.user_id,
        username: user.username,
        created_by: req.user?.username,
      });

      success(res, userWithoutPassword, 'User created successfully', 201);
    } catch (error: any) {
      logger.error('Failed to create user', { error: error.message });

      if (error.message.includes('already exists')) {
        errors.conflict(res, error.message);
      } else {
        errors.badRequest(res, error.message);
      }
    }
  })
);

/**
 * @route   PUT /api/v1/users/:id
 * @desc    Update user
 * @access  Private (Admin, or own profile for limited fields)
 */
router.put(
  '/:id',
  authenticate,
  validate(updateUserSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.params.id;
    const updateData = req.body;

    // Non-admins can only update their own profile and limited fields
    if (req.user?.user_id !== userId && req.user?.role !== UserRole.ADMIN) {
      errors.forbidden(res, 'Access denied');
      return;
    }

    // Non-admins cannot change role or is_active
    if (req.user?.role !== UserRole.ADMIN) {
      delete updateData.role;
      delete updateData.is_active;
      delete updateData.department_id;
    }

    try {
      const updates: string[] = [];
      const params: any[] = [];
      let paramIndex = 1;

      if (updateData.email !== undefined) {
        updates.push(`email = $${paramIndex}`);
        params.push(updateData.email);
        paramIndex++;
      }

      if (updateData.full_name !== undefined) {
        updates.push(`full_name = $${paramIndex}`);
        params.push(updateData.full_name);
        paramIndex++;
      }

      if (updateData.role !== undefined) {
        updates.push(`role = $${paramIndex}`);
        params.push(updateData.role);
        paramIndex++;
      }

      if (updateData.department_id !== undefined) {
        updates.push(`department_id = $${paramIndex}`);
        params.push(updateData.department_id);
        paramIndex++;
      }

      if (updateData.is_active !== undefined) {
        updates.push(`is_active = $${paramIndex}`);
        params.push(updateData.is_active);
        paramIndex++;
      }

      updates.push(`updated_at = NOW()`);

      if (updates.length === 1) {
        errors.badRequest(res, 'No fields to update');
        return;
      }

      params.push(userId);

      const result = await pool.query(
        `UPDATE users 
         SET ${updates.join(', ')}
         WHERE user_id = $${paramIndex}
         RETURNING user_id, username, email, full_name, role, department_id, is_active,
                   last_login_at, mfa_enabled, created_at, updated_at`,
        params
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `User ${userId} not found`);
        return;
      }

      logger.info('User updated', { user_id: userId, updated_by: req.user?.username });

      success(res, result.rows[0], 'User updated successfully');
    } catch (error: any) {
      logger.error('Failed to update user', { user_id: userId, error: error.message });
      errors.internalError(res, 'Failed to update user');
    }
  })
);

/**
 * @route   DELETE /api/v1/users/:id
 * @desc    Delete user (soft delete - mark as inactive)
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.params.id;

    // Prevent self-deletion
    if (req.user?.user_id === userId) {
      errors.badRequest(res, 'Cannot delete your own account');
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE users 
         SET is_active = false, updated_at = NOW()
         WHERE user_id = $1
         RETURNING user_id`,
        [userId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `User ${userId} not found`);
        return;
      }

      // Invalidate user sessions
      await pool.query('DELETE FROM user_sessions WHERE user_id = $1', [userId]);

      logger.info('User deleted (soft delete)', {
        user_id: userId,
        deleted_by: req.user?.username,
      });

      success(res, null, 'User deleted successfully');
    } catch (error: any) {
      logger.error('Failed to delete user', { user_id: userId, error: error.message });
      errors.internalError(res, 'Failed to delete user');
    }
  })
);

/**
 * @route   POST /api/v1/users/:id/reset-password
 * @desc    Reset user password (Admin only)
 * @access  Private (Admin only)
 */
router.post(
  '/:id/reset-password',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.params.id;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      errors.badRequest(res, 'New password must be at least 8 characters');
      return;
    }

    try {
      const bcrypt = require('bcrypt');
      const password_hash = await bcrypt.hash(newPassword, 12);

      const result = await pool.query(
        `UPDATE users 
         SET password_hash = $1, failed_login_attempts = 0, account_locked_until = NULL, updated_at = NOW()
         WHERE user_id = $2
         RETURNING user_id`,
        [password_hash, userId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `User ${userId} not found`);
        return;
      }

      // Invalidate all user sessions
      await pool.query('DELETE FROM user_sessions WHERE user_id = $1', [userId]);

      logger.info('User password reset by admin', {
        user_id: userId,
        reset_by: req.user?.username,
      });

      success(res, null, 'Password reset successfully');
    } catch (error: any) {
      logger.error('Failed to reset password', { user_id: userId, error: error.message });
      errors.internalError(res, 'Failed to reset password');
    }
  })
);

/**
 * @route   POST /api/v1/users/:id/unlock
 * @desc    Unlock user account (Admin only)
 * @access  Private (Admin only)
 */
router.post(
  '/:id/unlock',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.params.id;

    try {
      const result = await pool.query(
        `UPDATE users 
         SET failed_login_attempts = 0, account_locked_until = NULL, updated_at = NOW()
         WHERE user_id = $1
         RETURNING user_id`,
        [userId]
      );

      if (result.rows.length === 0) {
        errors.notFound(res, `User ${userId} not found`);
        return;
      }

      logger.info('User account unlocked', {
        user_id: userId,
        unlocked_by: req.user?.username,
      });

      success(res, null, 'Account unlocked successfully');
    } catch (error: any) {
      logger.error('Failed to unlock account', { user_id: userId, error: error.message });
      errors.internalError(res, 'Failed to unlock account');
    }
  })
);

export default router;

// Made with Bob

import { Router, Request, Response } from 'express';
import { authService } from '../services/authService';
import { authenticate } from '../middleware/auth';
import { validate, schemas } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, errors } from '../utils/response';
import logger from '../utils/logger';

const router = Router();

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  validate(schemas.login),
  asyncHandler(async (req: Request, res: Response) => {
    const { username, password } = req.body;
    const ipAddress = req.ip;
    const userAgent = req.get('user-agent');

    try {
      const result = await authService.login(
        { username, password },
        ipAddress,
        userAgent
      );

      logger.info('User logged in successfully', { username, ip: ipAddress });

      success(res, result, 'Login successful');
    } catch (error: any) {
      logger.warn('Login failed', { username, ip: ipAddress, error: error.message });
      errors.unauthorized(res, error.message);
    }
  })
);

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register new user
 * @access  Public (or Admin only in production)
 */
router.post(
  '/register',
  validate(schemas.register),
  asyncHandler(async (req: Request, res: Response) => {
    const userData = req.body;

    try {
      const user = await authService.register(userData);

      logger.info('User registered successfully', { username: user.username });

      // Remove password hash from response
      const { password_hash, ...userWithoutPassword } = user;

      success(res, userWithoutPassword, 'Registration successful', 201);
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        errors.conflict(res, error.message);
      } else {
        errors.badRequest(res, error.message);
      }
    }
  })
);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post(
  '/refresh',
  asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      errors.badRequest(res, 'Refresh token is required');
      return;
    }

    try {
      const result = await authService.refreshToken(refreshToken);

      logger.info('Token refreshed successfully');

      success(res, result, 'Token refreshed successfully');
    } catch (error: any) {
      logger.warn('Token refresh failed', { error: error.message });
      errors.unauthorized(res, error.message);
    }
  })
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.user_id;

    if (!userId) {
      errors.unauthorized(res, 'User not authenticated');
      return;
    }

    try {
      await authService.logout(userId);

      logger.info('User logged out successfully', { user_id: userId });

      success(res, null, 'Logout successful');
    } catch (error: any) {
      logger.error('Logout failed', { user_id: userId, error: error.message });
      errors.internalError(res, 'Logout failed');
    }
  })
);

/**
 * @route   POST /api/v1/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.user_id;
    const { oldPassword, newPassword } = req.body;

    if (!userId) {
      errors.unauthorized(res, 'User not authenticated');
      return;
    }

    if (!oldPassword || !newPassword) {
      errors.badRequest(res, 'Old password and new password are required');
      return;
    }

    if (newPassword.length < 8) {
      errors.badRequest(res, 'New password must be at least 8 characters');
      return;
    }

    try {
      await authService.changePassword(userId, oldPassword, newPassword);

      logger.info('Password changed successfully', { user_id: userId });

      success(res, null, 'Password changed successfully');
    } catch (error: any) {
      logger.warn('Password change failed', { user_id: userId, error: error.message });
      
      if (error.message.includes('incorrect')) {
        errors.badRequest(res, error.message);
      } else {
        errors.internalError(res, 'Password change failed');
      }
    }
  })
);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user info
 * @access  Private
 */
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user;

    if (!user) {
      errors.unauthorized(res, 'User not authenticated');
      return;
    }

    success(res, user, 'User info retrieved successfully');
  })
);

/**
 * @route   POST /api/v1/auth/verify
 * @desc    Verify token validity
 * @access  Public
 */
router.post(
  '/verify',
  asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body;

    if (!token) {
      errors.badRequest(res, 'Token is required');
      return;
    }

    try {
      const decoded = authService.verifyAccessToken(token);
      success(res, { valid: true, user: decoded }, 'Token is valid');
    } catch (error) {
      success(res, { valid: false }, 'Token is invalid or expired');
    }
  })
);

export default router;

// Made with Bob

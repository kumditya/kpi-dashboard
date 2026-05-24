import { Router, Request, Response } from 'express';
import { departmentService } from '../services/departmentService';
import { authenticate, authorize } from '../middleware/auth';
import { validate, schemas } from '../middleware/validation';
import { asyncHandler } from '../middleware/errorHandler';
import { success, errors } from '../utils/response';
import { UserRole } from '../types';
import Joi from 'joi';
import logger from '../utils/logger';

const router = Router();

// Query validation schema
const statsQuerySchema = Joi.object({
  from: Joi.date().iso().required(),
  to: Joi.date().iso().min(Joi.ref('from')).required(),
});

/**
 * @route   GET /api/v1/departments
 * @desc    Get all departments
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const includeInactive = req.query.include_inactive === 'true';

    try {
      const departments = await departmentService.getAllDepartments(includeInactive);

      // Filter for department heads
      let filteredDepartments = departments;
      if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
        filteredDepartments = departments.filter(
          (dept) => dept.department_id === req.user?.department_id
        );
      }

      logger.info('Departments retrieved', {
        count: filteredDepartments.length,
        include_inactive: includeInactive,
        user: req.user?.username,
      });

      success(res, filteredDepartments, 'Departments retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve departments', { error: error.message });
      errors.internalError(res, 'Failed to retrieve departments');
    }
  })
);

/**
 * @route   GET /api/v1/departments/:id
 * @desc    Get department by ID
 * @access  Private
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const departmentId = req.params.id;

    // Department heads can only see their own department
    if (
      req.user?.role === UserRole.DEPARTMENT_HEAD &&
      req.user.department_id !== departmentId
    ) {
      errors.forbidden(res, 'Access denied to this department');
      return;
    }

    try {
      const department = await departmentService.getDepartmentById(departmentId);

      if (!department) {
        errors.notFound(res, `Department ${departmentId} not found`);
        return;
      }

      logger.info('Department retrieved', { department_id: departmentId });

      success(res, department, 'Department retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve department', {
        department_id: departmentId,
        error: error.message,
      });
      errors.internalError(res, 'Failed to retrieve department');
    }
  })
);

/**
 * @route   POST /api/v1/departments
 * @desc    Create new department
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize(UserRole.ADMIN),
  validate(schemas.createDepartment),
  asyncHandler(async (req: Request, res: Response) => {
    const departmentData = {
      ...req.body,
      created_by: req.user?.username,
    };

    try {
      const department = await departmentService.createDepartment(departmentData);

      logger.info('Department created', {
        department_id: department.department_id,
        user: req.user?.username,
      });

      success(res, department, 'Department created successfully', 201);
    } catch (error: any) {
      logger.error('Failed to create department', { error: error.message });

      if (error.message.includes('already exists')) {
        errors.conflict(res, error.message);
      } else {
        errors.badRequest(res, error.message);
      }
    }
  })
);

/**
 * @route   PUT /api/v1/departments/:id
 * @desc    Update department
 * @access  Private (Admin, Manager)
 */
router.put(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.MANAGER),
  validate(schemas.updateDepartment),
  asyncHandler(async (req: Request, res: Response) => {
    const departmentId = req.params.id;
    const updateData = {
      ...req.body,
      updated_by: req.user?.username,
    };

    try {
      const department = await departmentService.updateDepartment(departmentId, updateData);

      logger.info('Department updated', {
        department_id: departmentId,
        user: req.user?.username,
      });

      success(res, department, 'Department updated successfully');
    } catch (error: any) {
      logger.error('Failed to update department', {
        department_id: departmentId,
        error: error.message,
      });

      if (error.message.includes('not found')) {
        errors.notFound(res, error.message);
      } else if (error.message.includes('No fields')) {
        errors.badRequest(res, error.message);
      } else {
        errors.internalError(res, 'Failed to update department');
      }
    }
  })
);

/**
 * @route   DELETE /api/v1/departments/:id
 * @desc    Delete department
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(async (req: Request, res: Response) => {
    const departmentId = req.params.id;

    try {
      await departmentService.deleteDepartment(departmentId);

      logger.info('Department deleted', {
        department_id: departmentId,
        user: req.user?.username,
      });

      success(res, null, 'Department deleted successfully');
    } catch (error: any) {
      logger.error('Failed to delete department', {
        department_id: departmentId,
        error: error.message,
      });

      if (error.message.includes('not found')) {
        errors.notFound(res, error.message);
      } else {
        errors.internalError(res, 'Failed to delete department');
      }
    }
  })
);

/**
 * @route   GET /api/v1/departments/:id/statistics
 * @desc    Get department statistics
 * @access  Private
 */
router.get(
  '/:id/statistics',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const departmentId = req.params.id;
    const { from, to } = req.query as any;

    if (!from || !to) {
      errors.badRequest(res, 'From and to dates are required');
      return;
    }

    // Department heads can only see their own department stats
    if (
      req.user?.role === UserRole.DEPARTMENT_HEAD &&
      req.user.department_id !== departmentId
    ) {
      errors.forbidden(res, 'Access denied to this department');
      return;
    }

    try {
      const stats = await departmentService.getDepartmentStatistics(departmentId, from, to);

      logger.info('Department statistics retrieved', {
        department_id: departmentId,
        from,
        to,
      });

      success(res, stats, 'Department statistics retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve department statistics', {
        department_id: departmentId,
        error: error.message,
      });

      if (error.message.includes('not found')) {
        errors.notFound(res, error.message);
      } else {
        errors.internalError(res, 'Failed to retrieve department statistics');
      }
    }
  })
);

/**
 * @route   GET /api/v1/departments/stats/all
 * @desc    Get all departments with statistics
 * @access  Private
 */
router.get(
  '/stats/all',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { from, to } = req.query as any;

    if (!from || !to) {
      errors.badRequest(res, 'From and to dates are required');
      return;
    }

    try {
      const departmentsWithStats = await departmentService.getAllDepartmentsWithStats(from, to);

      // Filter for department heads
      let filteredData = departmentsWithStats;
      if (req.user?.role === UserRole.DEPARTMENT_HEAD && req.user.department_id) {
        filteredData = departmentsWithStats.filter(
          (dept) => dept.department_id === req.user?.department_id
        );
      }

      logger.info('All departments with statistics retrieved', {
        from,
        to,
        count: filteredData.length,
      });

      success(res, filteredData, 'Departments with statistics retrieved successfully');
    } catch (error: any) {
      logger.error('Failed to retrieve departments with statistics', {
        error: error.message,
      });
      errors.internalError(res, 'Failed to retrieve departments with statistics');
    }
  })
);

export default router;

// Made with Bob

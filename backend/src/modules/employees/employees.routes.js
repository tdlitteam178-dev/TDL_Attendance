import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { badRequest } from '../../utils/AppError.js';
import * as employeeService from './employees.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

const photoUpload = (req, res, next) =>
  upload.single('photo')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(badRequest('Photo exceeds maximum size of 10MB'));
    }
    return next(badRequest('Photo upload failed: ' + err.message));
  });

const employeeCreateSchema = z.object({
  employee_id: z.string().min(2, 'Employee ID is required'),
  name: z.string().min(2, 'Employee name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'employee']).default('employee'),
  account_status: z.enum(['active', 'inactive']).default('active'),
});

const employeeUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['admin', 'employee']).optional(),
  account_status: z.enum(['active', 'inactive']).optional(),
});

const passwordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const router = Router();

// Employee self profile photo streaming
router.get('/me/photo', authenticate, async (req, res, next) => {
  try {
    if (!req.user.employee_id) {
      return next(badRequest('User does not have an employee ID'));
    }
    await employeeService.streamProfilePhoto(req.user.employee_id, res);
  } catch (err) {
    next(err);
  }
});

// List all employees (Admin)
router.get('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const list = await employeeService.listEmployees();
    res.json({ success: true, employees: list });
  } catch (err) {
    next(err);
  }
});

// Create employee (Admin)
router.post('/', authenticate, requireAdmin, validate({ body: employeeCreateSchema }), async (req, res, next) => {
  try {
    const emp = await employeeService.createEmployee(req.body, req.user);
    res.status(201).json({ success: true, message: 'Employee created successfully', employee: emp });
  } catch (err) {
    next(err);
  }
});

// Get single employee
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const emp = await employeeService.getEmployeeById(req.params.id);
    res.json({ success: true, employee: emp });
  } catch (err) {
    next(err);
  }
});

// Update employee (Admin)
router.put('/:id', authenticate, requireAdmin, validate({ body: employeeUpdateSchema }), async (req, res, next) => {
  try {
    const updated = await employeeService.updateEmployee(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Employee updated successfully', employee: updated });
  } catch (err) {
    next(err);
  }
});

// Reset password (Admin)
router.put('/:id/password', authenticate, requireAdmin, validate({ body: passwordSchema }), async (req, res, next) => {
  try {
    await employeeService.setPassword(req.params.id, req.body.password, req.user);
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// Delete employee (Admin)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await employeeService.deleteEmployee(req.params.id, req.user);
    res.json({ success: true, message: 'Employee deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// Upload profile photo (Admin or Self)
router.post('/:id/photo', authenticate, photoUpload, async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return next(badRequest('Please attach a photograph to upload'));
    }
    const result = await employeeService.uploadProfilePhoto(req.params.id, req.file.buffer, req.user);
    res.json({ success: true, message: 'Profile photo updated successfully', ...result });
  } catch (err) {
    next(err);
  }
});

// Stream profile photo (Authenticated)
router.get('/:id/photo', authenticate, async (req, res, next) => {
  try {
    await employeeService.streamProfilePhoto(req.params.id, res);
  } catch (err) {
    next(err);
  }
});

export default router;

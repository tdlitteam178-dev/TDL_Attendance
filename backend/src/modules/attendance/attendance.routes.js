import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { badRequest } from '../../utils/AppError.js';
import * as attendanceService from './attendance.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

const webcamPhotoUpload = (req, res, next) =>
  upload.single('photo')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(badRequest('Attendance photograph exceeds maximum allowed size of 10MB'));
    }
    return next(badRequest('Attendance capture upload failed: ' + err.message));
  });

const correctSchema = z.object({
  status: z.enum(['present', 'absent', 'incomplete', 'checked_out']).optional(),
  check_in: z.string().optional(),
  check_out: z.string().optional(),
  remarks: z.string().optional(),
  reason: z.string().min(2, 'Correction reason is required'),
});

const router = Router();

// Employee: Check today's attendance status
router.get('/today', authenticate, async (req, res, next) => {
  try {
    if (!req.user.employee_id) {
      return next(badRequest('Employee profile required'));
    }
    const status = await attendanceService.getTodayStatus(req.user.employee_id);
    res.json({ success: true, ...status });
  } catch (err) {
    next(err);
  }
});

// Employee: Mark Check-In with webcam photo
router.post('/check-in', authenticate, webcamPhotoUpload, async (req, res, next) => {
  try {
    if (!req.user.employee_id) {
      return next(badRequest('Employee ID required for attendance marking'));
    }
    if (!req.file || !req.file.buffer) {
      return next(badRequest('Live webcam photograph is required to mark check-in'));
    }
    const result = await attendanceService.markCheckIn(req.user.employee_id, req.file.buffer);
    res.status(201).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// Employee: Mark Check-Out with webcam photo
router.post('/check-out', authenticate, webcamPhotoUpload, async (req, res, next) => {
  try {
    if (!req.user.employee_id) {
      return next(badRequest('Employee ID required for attendance marking'));
    }
    if (!req.file || !req.file.buffer) {
      return next(badRequest('Live webcam photograph is required to mark check-out'));
    }
    const result = await attendanceService.markCheckOut(req.user.employee_id, req.file.buffer);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

// Employee: Personal attendance history
router.get('/history', authenticate, async (req, res, next) => {
  try {
    if (!req.user.employee_id) {
      return next(badRequest('Employee ID required'));
    }
    const { month, year } = req.query;
    const history = await attendanceService.getEmployeeHistory(req.user.employee_id, { month, year });
    res.json({ success: true, ...history });
  } catch (err) {
    next(err);
  }
});

// Admin: Today's statistics
router.get('/stats/today', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const stats = await attendanceService.getTodayStats();
    res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
});

// Admin: View all attendance records
router.get('/all', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const records = await attendanceService.getAllAttendance(req.query);
    res.json({ success: true, records });
  } catch (err) {
    next(err);
  }
});

// Stream Attendance Photo (check-in or check-out)
router.get('/:id/photo/:type', authenticate, async (req, res, next) => {
  try {
    const { id, type } = req.params;
    if (type !== 'check-in' && type !== 'check-out') {
      return next(badRequest('Invalid photo type. Must be "check-in" or "check-out"'));
    }
    await attendanceService.streamAttendancePhoto(id, type, req.user, res);
  } catch (err) {
    next(err);
  }
});

// Admin: Correct attendance record
router.put('/:id/correct', authenticate, requireAdmin, validate({ body: correctSchema }), async (req, res, next) => {
  try {
    const updated = await attendanceService.correctAttendance(req.params.id, req.body, req.user);
    res.json({ success: true, message: 'Attendance record corrected successfully', record: updated });
  } catch (err) {
    next(err);
  }
});

export default router;

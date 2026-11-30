import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.js';
import * as reportService from './reports.service.js';

const router = Router();

// Get attendance report data (JSON) - Admin only
router.get('/attendance', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await reportService.getReportData(req.query);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
});

// Download Excel report (.xlsx) - Admin only
router.get('/export/excel', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { buffer, filename } = await reportService.exportReportExcel(req.query, req.user);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// Download PDF report (.pdf) - Admin only
router.get('/export/pdf', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { buffer, filename } = await reportService.exportReportPDF(req.query, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

export default router;

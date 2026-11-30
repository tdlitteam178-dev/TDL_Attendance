import { getAllAttendance } from '../attendance/attendance.service.js';
import { generateAttendanceExcel } from '../../services/excel.js';
import { generateAttendancePDF } from '../../services/pdf.js';
import { formatISTDate } from '../../utils/dates.js';

export async function getReportData(filters = {}) {
  const records = await getAllAttendance(filters);

  let totalPresent = 0;
  let totalIncomplete = 0;
  let totalAbsent = 0;

  records.forEach((r) => {
    const hasIn = Boolean(r.check_in_timestamp || r.check_in);
    const hasOut = Boolean(r.check_out_timestamp || r.check_out);
    if (hasIn && hasOut) {
      totalPresent++;
    } else if (hasIn && !hasOut) {
      totalIncomplete++;
    } else if (r.status === 'absent') {
      totalAbsent++;
    }
  });

  return {
    records,
    summary: {
      totalRecords: records.length,
      totalPresent,
      totalIncomplete,
      totalAbsent,
    },
  };
}

export async function exportReportExcel(filters, user) {
  const { records, summary } = await getReportData(filters);

  let dateRange = 'All Time';
  if (filters.date) {
    dateRange = formatISTDate(filters.date);
  } else if (filters.startDate && filters.endDate) {
    dateRange = `${formatISTDate(filters.startDate)} to ${formatISTDate(filters.endDate)}`;
  } else if (filters.startDate) {
    dateRange = `From ${formatISTDate(filters.startDate)}`;
  }

  let title = 'TDL GROUP - ATTENDANCE REPORT';
  if (filters.employee_id) {
    title += ` (Employee: ${filters.employee_id})`;
  }

  const buffer = await generateAttendanceExcel({
    title,
    dateRange,
    generatedBy: user.name || user.username,
    records,
    summary,
  });

  return {
    buffer,
    filename: `TDL_Attendance_Report_${filters.employee_id || 'All'}_${Date.now()}.xlsx`,
  };
}

export async function exportReportPDF(filters, user) {
  const { records, summary } = await getReportData(filters);

  let dateRange = 'All Time';
  if (filters.date) {
    dateRange = formatISTDate(filters.date);
  } else if (filters.startDate && filters.endDate) {
    dateRange = `${formatISTDate(filters.startDate)} to ${formatISTDate(filters.endDate)}`;
  } else if (filters.startDate) {
    dateRange = `From ${formatISTDate(filters.startDate)}`;
  }

  let title = 'Employee Attendance Report';
  if (filters.employee_id) {
    title += ` - Employee ID: ${filters.employee_id}`;
  }

  const buffer = await generateAttendancePDF({
    title,
    dateRange,
    generatedBy: user.name || user.username,
    records,
    summary,
  });

  return {
    buffer,
    filename: `TDL_Attendance_Report_${filters.employee_id || 'All'}_${Date.now()}.pdf`,
  };
}

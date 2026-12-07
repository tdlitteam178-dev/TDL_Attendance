import ExcelJS from 'exceljs';
import { formatISTDate, formatISTTime } from '../utils/dates.js';

export async function generateAttendanceExcel({ title, dateRange, generatedBy, records, summary }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'TDL Group of Companies';
  wb.created = new Date();

  const ws = wb.addWorksheet('Attendance Report');

  // Title & Metadata
  const titleRow = ws.addRow(['TDL GROUP OF COMPANIES - MOVIE MAKERS']);
  titleRow.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF0B1B36' } };

  const subRow = ws.addRow([title || 'EMPLOYEE ATTENDANCE REPORT']);
  subRow.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF334155' } };

  if (dateRange) {
    const rangeRow = ws.addRow([`Date Range: ${dateRange}`]);
    rangeRow.font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF64748B' } };
  }

  const metaRow = ws.addRow([`Generated on: ${formatISTDate(new Date())} at ${formatISTTime(new Date())}${generatedBy ? ` by ${generatedBy}` : ''}`]);
  metaRow.font = { name: 'Arial', size: 9, color: { argb: 'FF64748B' } };

  ws.addRow([]); // spacing

  // Summary Section
  if (summary) {
    const sumHeader = ws.addRow(['Attendance Summary']);
    sumHeader.font = { name: 'Arial', size: 11, bold: true };
    const r1 = ws.addRow(['Total Records', summary.totalRecords || records.length]);
    const r2 = ws.addRow(['Present Days / Check-ins', summary.totalPresent || 0]);
    const r3 = ws.addRow(['Incomplete Check-outs', summary.totalIncomplete || 0]);
    const r4 = ws.addRow(['Absent Records', summary.totalAbsent || 0]);
    [r1, r2, r3, r4].forEach((r) => {
      r.getCell(1).font = { bold: true };
      r.getCell(2).alignment = { horizontal: 'left' };
    });
    ws.addRow([]); // spacing
  }

  // Table Columns
  const headers = ['Employee ID', 'Employee Name', 'Date', 'Check-In', 'Check-Out', 'Working Hours', 'Status', 'Remarks'];
  const tableHeader = ws.addRow(headers);
  tableHeader.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  tableHeader.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B1B36' }, // Navy blue
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Data rows
  records.forEach((r) => {
    const row = ws.addRow([
      r.employee_id,
      r.employee_name || '-',
      formatISTDate(r.attendance_date),
      r.check_in_timestamp ? formatISTTime(r.check_in_timestamp) : r.check_in ? formatISTTime(r.check_in) : '-',
      r.check_out_timestamp ? formatISTTime(r.check_out_timestamp) : r.check_out ? formatISTTime(r.check_out) : '-',
      r.working_hours ? `${r.working_hours} hrs` : '-',
      (r.status || 'present').toUpperCase(),
      r.remarks || (r.is_corrected ? `Corrected: ${r.correction_reason || ''}` : '-'),
    ]);

    row.font = { name: 'Arial', size: 10 };
    row.getCell(1).alignment = { horizontal: 'center' };
    row.getCell(3).alignment = { horizontal: 'center' };
    row.getCell(4).alignment = { horizontal: 'center' };
    row.getCell(5).alignment = { horizontal: 'center' };
    row.getCell(6).alignment = { horizontal: 'center' };
    row.getCell(7).alignment = { horizontal: 'center' };

    // Status coloring
    const statusCell = row.getCell(7);
    const st = (r.status || '').toLowerCase();
    if (st === 'present' || st === 'checked_out') {
      statusCell.font = { color: { argb: 'FF059669' }, bold: true };
    } else if (st === 'incomplete') {
      statusCell.font = { color: { argb: 'FFD97706' }, bold: true };
    } else if (st === 'absent') {
      statusCell.font = { color: { argb: 'FFDC2626' }, bold: true };
    }
  });

  // Auto-fit column widths
  ws.columns.forEach((column) => {
    let maxLength = 12;
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      const v = cell.value ? cell.value.toString() : '';
      if (v.length > maxLength) maxLength = Math.min(v.length, 30);
    });
    column.width = maxLength + 3;
  });

  return await wb.xlsx.writeBuffer();
}

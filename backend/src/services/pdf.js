import PDFDocument from 'pdfkit';
import { formatISTDate, formatISTTime } from '../utils/dates.js';

export function generateAttendancePDF({ title, dateRange, generatedBy, records, summary }) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Header Branding
      doc.rect(40, 40, 515, 6).fill('#0B1B36'); // Navy banner
      doc.moveDown(1);

      doc.font('Helvetica-Bold').fontSize(16).fillColor('#0B1B36').text('TDL GROUP OF COMPANIES', 40, 55);
      doc.fontSize(11).fillColor('#64748B').text('Movie Makers - Employee Attendance Management System', 40, 75);

      doc.fontSize(14).fillColor('#1E293B').text(title || 'Attendance Report', 40, 100);

      doc.fontSize(9).fillColor('#64748B')
        .text(`Date Range: ${dateRange || 'All Time'}   |   Generated: ${formatISTDate(new Date())} at ${formatISTTime(new Date())}${generatedBy ? ` by ${generatedBy}` : ''}`, 40, 120);

      doc.moveTo(40, 135).lineTo(555, 135).strokeColor('#E2E8F0').stroke();

      // Summary Box
      if (summary) {
        doc.rect(40, 145, 515, 45).fill('#F8FAFC').strokeColor('#E2E8F0').stroke();
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155');
        doc.text(`Total Records: ${summary.totalRecords || records.length}`, 55, 155);
        doc.text(`Present: ${summary.totalPresent || 0}`, 180, 155);
        doc.text(`Incomplete: ${summary.totalIncomplete || 0}`, 300, 155);
        doc.text(`Absent: ${summary.totalAbsent || 0}`, 430, 155);
        doc.moveDown(2);
      }

      // Table Setup
      let currentY = summary ? 205 : 155;
      const colX = {
        empId: 40,
        name: 110,
        date: 210,
        checkIn: 280,
        checkOut: 360,
        status: 450,
      };

      // Table Header
      doc.rect(40, currentY, 515, 20).fill('#0B1B36');
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#FFFFFF');
      doc.text('Emp ID', colX.empId + 5, currentY + 5);
      doc.text('Employee Name', colX.name, currentY + 5);
      doc.text('Date', colX.date, currentY + 5);
      doc.text('Check-In', colX.checkIn, currentY + 5);
      doc.text('Check-Out', colX.checkOut, currentY + 5);
      doc.text('Status', colX.status, currentY + 5);

      currentY += 24;

      // Table Rows
      doc.font('Helvetica').fontSize(8);
      records.forEach((r, idx) => {
        // Page break check
        if (currentY > 750) {
          doc.addPage();
          currentY = 40;
          doc.rect(40, currentY, 515, 20).fill('#0B1B36');
          doc.font('Helvetica-Bold').fontSize(9).fillColor('#FFFFFF');
          doc.text('Emp ID', colX.empId + 5, currentY + 5);
          doc.text('Employee Name', colX.name, currentY + 5);
          doc.text('Date', colX.date, currentY + 5);
          doc.text('Check-In', colX.checkIn, currentY + 5);
          doc.text('Check-Out', colX.checkOut, currentY + 5);
          doc.text('Status', colX.status, currentY + 5);
          currentY += 24;
          doc.font('Helvetica').fontSize(8);
        }

        // Zebra striping
        if (idx % 2 === 1) {
          doc.rect(40, currentY - 2, 515, 18).fill('#F8FAFC');
        }

        doc.fillColor('#1E293B');
        doc.text(r.employee_id, colX.empId + 5, currentY + 2);
        doc.text((r.employee_name || '-').slice(0, 18), colX.name, currentY + 2);
        doc.text(formatISTDate(r.attendance_date), colX.date, currentY + 2);
        doc.text(r.check_in_timestamp ? formatISTTime(r.check_in_timestamp) : r.check_in ? formatISTTime(r.check_in) : '-', colX.checkIn, currentY + 2);
        doc.text(r.check_out_timestamp ? formatISTTime(r.check_out_timestamp) : r.check_out ? formatISTTime(r.check_out) : '-', colX.checkOut, currentY + 2);

        const st = (r.status || 'present').toLowerCase();
        if (st === 'present' || st === 'checked_out') {
          doc.fillColor('#059669').font('Helvetica-Bold').text(st.toUpperCase(), colX.status, currentY + 2);
        } else if (st === 'incomplete') {
          doc.fillColor('#D97706').font('Helvetica-Bold').text('INCOMPLETE', colX.status, currentY + 2);
        } else {
          doc.fillColor('#DC2626').font('Helvetica-Bold').text(st.toUpperCase(), colX.status, currentY + 2);
        }
        doc.font('Helvetica');

        currentY += 18;
      });

      // Footer
      doc.fontSize(8).fillColor('#94A3B8')
        .text('This is an official computer-generated document from TDL Group Attendance Management System.', 40, 790, { align: 'center', width: 515 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

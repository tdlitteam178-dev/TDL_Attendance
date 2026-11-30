import assert from 'node:assert';
import sharp from 'sharp';

const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('====================================================');
  console.log('STARTING TDL ATTENDANCE SYSTEM INTEGRATION TESTS');
  console.log('====================================================\n');

  // 1. Health check
  console.log('1. Testing /api/health...');
  const healthRes = await fetch(`${BASE_URL}/health`).then((r) => r.json());
  assert.strictEqual(healthRes.status, 'ok', 'Health status should be ok');
  console.log('✓ Health check passed:', healthRes.time, healthRes.date);

  // 2. Admin Login
  console.log('\n2. Testing Admin Login...');
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'admin', password: 'TDLadmin@2026' }),
  });
  const adminData = await adminLoginRes.json();
  assert.strictEqual(adminData.success, true, 'Admin login should succeed');
  assert.strictEqual(adminData.user.role, 'admin', 'Role should be admin');
  const adminToken = adminData.token;
  console.log('✓ Admin login successful. Token acquired.');

  // 3. Admin: Create a new employee
  const testEmpId = `TDL${Math.floor(100 + Math.random() * 899)}`;
  console.log(`\n3. Testing Admin Create Employee (${testEmpId})...`);
  const createEmpRes = await fetch(`${BASE_URL}/employees`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      employee_id: testEmpId,
      name: 'Test Verification User',
      email: `${testEmpId.toLowerCase()}@tdlgroup.com`,
      password: 'TestPass@2026',
      role: 'employee',
      account_status: 'active',
    }),
  });
  const createEmpData = await createEmpRes.json();
  assert.strictEqual(createEmpData.success, true, 'Employee creation should succeed');
  console.log('✓ Employee created:', createEmpData.employee.employee_id, createEmpData.employee.name);

  // 4. Employee Login with new credentials
  console.log('\n4. Testing Employee Login with new account...');
  const empLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: testEmpId, password: 'TestPass@2026' }),
  });
  const empData = await empLoginRes.json();
  assert.strictEqual(empData.success, true, 'Employee login should succeed');
  assert.strictEqual(empData.user.employee_id, testEmpId);
  const empToken = empData.token;
  console.log('✓ Employee login successful.');

  // 5. Test Profile Photo Upload (Sharp crop 256x256 + WebP + Google Drive)
  console.log('\n5. Testing Profile Photo Upload to Google Drive...');
  // Generate a test valid JPEG image buffer using Sharp
  const sampleJpeg = await sharp({
    create: {
      width: 400,
      height: 400,
      channels: 3,
      background: { r: 11, g: 27, b: 54 }, // Navy blue
    },
  }).jpeg().toBuffer();

  const photoForm = new FormData();
  photoForm.append('photo', new Blob([sampleJpeg], { type: 'image/jpeg' }), 'avatar.jpg');

  const photoUploadRes = await fetch(`${BASE_URL}/employees/${testEmpId}/photo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${empToken}` },
    body: photoForm,
  });
  const photoUploadData = await photoUploadRes.json();
  assert.strictEqual(photoUploadData.success, true, 'Profile photo upload should succeed');
  assert.ok(photoUploadData.photo_drive_file_id, 'Should receive Google Drive file ID');
  console.log('✓ Profile photo uploaded to Google Drive. File ID:', photoUploadData.photo_drive_file_id);

  // 6. Test Profile Photo Streaming
  console.log('\n6. Testing Profile Photo Streaming...');
  const streamRes = await fetch(`${BASE_URL}/employees/${testEmpId}/photo`, {
    headers: { Authorization: `Bearer ${empToken}` },
  });
  assert.strictEqual(streamRes.status, 200, 'Streaming profile photo should return 200');
  assert.strictEqual(streamRes.headers.get('content-type'), 'image/webp', 'Content-Type should be image/webp');
  assert.strictEqual(streamRes.headers.get('x-content-type-options'), 'nosniff', 'Security header nosniff should be present');
  const photoBuffer = await streamRes.arrayBuffer();
  assert.ok(photoBuffer.byteLength > 100, 'Streamed buffer should have bytes');
  console.log('✓ Profile photo streamed successfully. Size:', photoBuffer.byteLength, 'bytes');

  // 7. Test Attendance Check-In with Webcam photo upload
  console.log('\n7. Testing Attendance Check-In (Webcam Photo)...');
  const sampleWebcamPhoto = await sharp({
    create: {
      width: 640,
      height: 480,
      channels: 3,
      background: { r: 46, g: 107, b: 69 }, // Green background
    },
  }).jpeg().toBuffer();

  const checkInForm = new FormData();
  checkInForm.append('photo', new Blob([sampleWebcamPhoto], { type: 'image/jpeg' }), 'checkin.jpg');

  const checkInRes = await fetch(`${BASE_URL}/attendance/check-in`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${empToken}` },
    body: checkInForm,
  });
  const checkInData = await checkInRes.json();
  assert.strictEqual(checkInData.success, true, 'Check-in should succeed');
  assert.ok(checkInData.attendance.check_in_timestamp, 'Server check_in_timestamp should be recorded');
  assert.ok(checkInData.attendance.check_in_photo_reference, 'Check-in Google Drive photo ref should be recorded');
  console.log('✓ Check-In marked successfully. Server Timestamp:', checkInData.attendance.check_in_timestamp);

  // 8. Test Duplicate Check-In Prevention
  console.log('\n8. Testing Duplicate Check-In Prevention...');
  const dupCheckInForm = new FormData();
  dupCheckInForm.append('photo', new Blob([sampleWebcamPhoto], { type: 'image/jpeg' }), 'checkin_dup.jpg');
  const dupCheckInRes = await fetch(`${BASE_URL}/attendance/check-in`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${empToken}` },
    body: dupCheckInForm,
  });
  assert.strictEqual(dupCheckInRes.status, 409, 'Duplicate check-in must return 409 Conflict');
  console.log('✓ Duplicate check-in correctly blocked with 409 Conflict.');

  // 9. Test Attendance Check-Out with Webcam photo upload
  console.log('\n9. Testing Attendance Check-Out (Webcam Photo)...');
  const checkOutForm = new FormData();
  checkOutForm.append('photo', new Blob([sampleWebcamPhoto], { type: 'image/jpeg' }), 'checkout.jpg');

  const checkOutRes = await fetch(`${BASE_URL}/attendance/check-out`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${empToken}` },
    body: checkOutForm,
  });
  const checkOutData = await checkOutRes.json();
  assert.strictEqual(checkOutData.success, true, 'Check-out should succeed');
  assert.ok(checkOutData.attendance.check_out_timestamp, 'Server check_out_timestamp should be recorded');
  assert.ok(checkOutData.attendance.check_out_photo_reference, 'Check-out photo ref should be recorded');
  console.log('✓ Check-Out marked successfully. Server Timestamp:', checkOutData.attendance.check_out_timestamp);

  // 10. Test Duplicate Check-Out Prevention
  console.log('\n10. Testing Duplicate Check-Out Prevention...');
  const dupCheckOutForm = new FormData();
  dupCheckOutForm.append('photo', new Blob([sampleWebcamPhoto], { type: 'image/jpeg' }), 'checkout_dup.jpg');
  const dupCheckOutRes = await fetch(`${BASE_URL}/attendance/check-out`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${empToken}` },
    body: dupCheckOutForm,
  });
  assert.strictEqual(dupCheckOutRes.status, 409, 'Duplicate check-out must return 409 Conflict');
  console.log('✓ Duplicate check-out correctly blocked with 409 Conflict.');

  // 11. Test Employee Attendance History
  console.log('\n11. Testing Employee Attendance History...');
  const historyRes = await fetch(`${BASE_URL}/attendance/history`, {
    headers: { Authorization: `Bearer ${empToken}` },
  });
  const historyData = await historyRes.json();
  assert.strictEqual(historyData.success, true);
  assert.ok(historyData.records.length >= 1, 'Should find at least 1 attendance record');
  console.log('✓ Attendance history retrieved. Summary:', historyData.summary);

  // 12. Test Admin Dashboard Stats & All Attendance View
  console.log('\n12. Testing Admin Attendance View and Stats...');
  const adminStatsRes = await fetch(`${BASE_URL}/attendance/stats/today`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  }).then((r) => r.json());
  assert.strictEqual(adminStatsRes.success, true);
  assert.ok(adminStatsRes.stats.totalEmployees >= 1);
  console.log('✓ Admin stats verified:', adminStatsRes.stats);

  // 13. Test Admin Attendance Photo Streaming
  console.log('\n13. Testing Admin Streaming of Attendance Photo...');
  const attPhotoRes = await fetch(`${BASE_URL}/attendance/${checkInData.attendance.id}/photo/check-in`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.strictEqual(attPhotoRes.status, 200, 'Attendance photo streaming should return 200');
  assert.strictEqual(attPhotoRes.headers.get('content-type'), 'image/webp');
  console.log('✓ Admin successfully streamed employee check-in photograph.');

  // 14. Test Excel Export
  console.log('\n14. Testing Excel Report Export (.xlsx)...');
  const excelRes = await fetch(`${BASE_URL}/reports/export/excel`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.strictEqual(excelRes.status, 200, 'Excel export should return 200');
  assert.ok(excelRes.headers.get('content-type').includes('spreadsheetml'), 'Should be xlsx content-type');
  const excelBuffer = await excelRes.arrayBuffer();
  assert.ok(excelBuffer.byteLength > 1000, 'Excel file should contain bytes');
  console.log('✓ Excel report generated successfully. Size:', excelBuffer.byteLength, 'bytes');

  // 15. Test PDF Export
  console.log('\n15. Testing PDF Report Export (.pdf)...');
  const pdfRes = await fetch(`${BASE_URL}/reports/export/pdf`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.strictEqual(pdfRes.status, 200, 'PDF export should return 200');
  assert.strictEqual(pdfRes.headers.get('content-type'), 'application/pdf', 'Should be application/pdf');
  const pdfBuffer = await pdfRes.arrayBuffer();
  assert.ok(pdfBuffer.byteLength > 1000, 'PDF file should contain bytes');
  console.log('✓ PDF report generated successfully. Size:', pdfBuffer.byteLength, 'bytes');

  // 16. Test Admin Attendance Record Correction
  console.log('\n16. Testing Admin Record Correction with Audit Log...');
  const correctRes = await fetch(`${BASE_URL}/attendance/${checkInData.attendance.id}/correct`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      status: 'present',
      remarks: 'Manager approved on-site duty',
      reason: 'Biometric capture timing regularized by HR',
    }),
  });
  const correctData = await correctRes.json();
  assert.strictEqual(correctData.success, true, 'Correction should succeed');
  assert.strictEqual(correctData.record.is_corrected, true);
  console.log('✓ Record corrected and audit log recorded.');

  // Clean up test employee
  console.log(`\n17. Cleaning up test employee ${testEmpId}...`);
  const delRes = await fetch(`${BASE_URL}/employees/${testEmpId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const delData = await delRes.json();
  assert.strictEqual(delData.success, true);
  console.log('✓ Test employee and Drive photo cleaned up.');

  console.log('\n====================================================');
  console.log('ALL INTEGRATION AND ACCEPTANCE TESTS PASSED (17/17)!');
  console.log('====================================================');
}

runTests().catch((err) => {
  console.error('\n❌ INTEGRATION TEST FAILED:', err);
  process.exit(1);
});

import { spawn } from 'node:child_process';

console.log('=====================================================');
console.log('  TDL GROUP - ATTENDANCE MANAGEMENT SYSTEM (MOVIE MAKERS)');
console.log('  Launching Backend (Port 5000) & Frontend (Port 5173)');
console.log('=====================================================\n');

// 1. Launch Backend API
const backend = spawn('npm', ['start'], {
  cwd: './backend',
  stdio: 'inherit',
  shell: true,
});

// 2. Launch Frontend Dev Server
const frontend = spawn('npm', ['run', 'dev'], {
  cwd: './frontend',
  stdio: 'inherit',
  shell: true,
});

function shutdown() {
  console.log('\nTerminating services...');
  backend.kill();
  frontend.kill();
  process.exit();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

const fs = require('fs');

const code = fs.readFileSync('src/modules/hrms/hrms/staff-member/src/presentation/views/EmployeeProfileView.tsx', 'utf8');
const lines = code.split('\n');
lines.forEach((l, i) => {
  if (l.includes('setActiveTab(') || l.includes('tab.id')) {
    console.log(`${i + 1}: ${l.trim()}`);
  }
});




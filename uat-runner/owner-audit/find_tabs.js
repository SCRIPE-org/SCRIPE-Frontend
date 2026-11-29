const fs = require('fs');
const lines = fs.readFileSync('SCRIPE-Frontend/src/modules/hrms/hrms/staff-member/src/presentation/views/EmployeeProfileView.tsx', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (l.includes('activeTab === "leaves"') || l.includes('activeTab === "compensation"') || l.includes('activeTab === "employment"') || l.includes('activeTab === "history"')) {
    console.log(i + 1, l.trim());
  }
});

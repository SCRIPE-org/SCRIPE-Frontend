const fs = require('fs');
const { queryDbJson } = require('./db.js');

const tables = [
  'staff_members',
  'employment_records',
  'staff_assignments',
  'employment_contracts',
  'employment_lifecycle_changes',
  'staff_personal_records',
  'staff_documents',
  'compensation_records',
  'compensation_components',
  'leave_balances',
  'leave_requests',
  'attendance_records',
  'payroll_employee_results',
  'payroll_line_items',
  'qualifications',
  'certifications',
  'staff_competencies',
  'staff_availabilities'
];

const exportData = {
  exportedAt: new Date().toISOString(),
  database: 'SCRIPE_SHARED',
  counts: {},
  data: {}
};

for (const t of tables) {
  try {
    const rows = queryDbJson(`SELECT * FROM hrms.${t}`);
    exportData.data[t] = rows;
    exportData.counts[t] = rows ? rows.length : 0;
  } catch (e) {
    console.error(`Error querying ${t}:`, e.message);
  }
}

fs.writeFileSync('docs/hrms/backups/employee_pre_cleanup_inventory.json', JSON.stringify(exportData, null, 2), 'utf8');
console.log('Export complete! Table counts:', JSON.stringify(exportData.counts, null, 2));

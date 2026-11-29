const fs = require('fs');

const content = fs.readFileSync('../docs/hrms/full-system-uat/SCENARIO_EXECUTION_MATRIX.csv', 'utf8').replace(/^\uFEFF/, '');
const lines = content.split('\n').filter(l => l.trim().length > 0);
const header = lines[0].split(',');

const statusCounts = {};
const categorySummary = {};

for (let i = 1; i < lines.length; i++) {
  // Simple CSV split handling quotes
  const row = lines[i];
  const parts = [];
  let inQuotes = false;
  let cur = '';
  for (let c = 0; c < row.length; c++) {
    const ch = row[c];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur);

  const id = parts[0]?.trim();
  const phase = parts[1]?.trim();
  const category = parts[2]?.trim();
  const status = parts[7]?.trim() || 'NOT_RUN';

  statusCounts[status] = (statusCounts[status] || 0) + 1;

  if (!categorySummary[category]) {
    categorySummary[category] = { total: 0, PASS: 0, FAIL: 0, NOT_RUN: 0, BLOCKED: 0 };
  }
  categorySummary[category].total++;
  categorySummary[category][status] = (categorySummary[category][status] || 0) + 1;
}

console.log('Header columns:', header);

console.log('Total Scenarios:', lines.length - 1);
console.log('Overall Status Counts:', statusCounts);
console.log('\n=== BY CATEGORY ===');
console.table(categorySummary);

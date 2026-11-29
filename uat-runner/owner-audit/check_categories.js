const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/SCENARIO_EXECUTION_LEDGER.csv'), 'utf8');

function parseCsvLine(line) {
  const row = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i+1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  row.push(cur);
  return row;
}

const lines = content.trim().split(/\r?\n/);
const catCounts = {};
for (let i = 1; i < lines.length; i++) {
  const r = parseCsvLine(lines[i]);
  const id = r[0];
  const status = r[14];
  const prefix = id.split('-')[0];
  if (!catCounts[prefix]) catCounts[prefix] = { TOTAL: 0, PASS: 0, NOT_RUN: 0, NOT_APPLICABLE: 0, OTHER: 0 };
  catCounts[prefix].TOTAL++;
  if (catCounts[prefix][status] !== undefined) catCounts[prefix][status]++;
  else catCounts[prefix].OTHER++;
}
console.log('Category breakdown of status in SCENARIO_EXECUTION_LEDGER.csv:');
console.table(catCounts);


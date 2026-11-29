const fs = require('fs');

const content = fs.readFileSync('../docs/hrms/full-system-uat/SCENARIO_EXECUTION_MATRIX.csv', 'utf8').replace(/^\uFEFF/, '');
const lines = content.split('\n').filter(l => l.trim().length > 0);

function parseCsvLine(row) {
  const parts = [];
  let inQuotes = false;
  let cur = '';
  for (let c = 0; c < row.length; c++) {
    const ch = row[c];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ',' && !inQuotes) { parts.push(cur); cur = ''; }
    else cur += ch;
  }
  parts.push(cur);
  return parts;
}

const groups = {};
for (let i = 1; i < lines.length; i++) {
  const p = parseCsvLine(lines[i]);
  const cat = p[2]?.trim() || 'UNKNOWN';
  if (!groups[cat]) groups[cat] = [];
  groups[cat].push({
    id: p[0]?.trim(),
    priority: p[4]?.trim(),
    scenario: p[5]?.trim(),
    expected: p[6]?.trim(),
    status: p[7]?.trim()
  });
}

fs.writeFileSync('./uat-runner/all_scenarios_by_category.json', JSON.stringify(groups, null, 2), 'utf8');
console.log('Saved categories:', Object.keys(groups));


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

const cat = process.argv[2];
for (let i = 1; i < lines.length; i++) {
  const p = parseCsvLine(lines[i]);
  if (!cat || p[2]?.trim() === cat) {
    console.log(`${p[0]?.trim()} [${p[2]?.trim()}]: ${p[5]?.trim()} -> Expected: ${p[6]?.trim()} (Status: ${p[7]?.trim()})`);
  }
}


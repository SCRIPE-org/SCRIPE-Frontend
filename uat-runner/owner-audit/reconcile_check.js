const fs = require('fs');
const path = require('path');

const ledgerPath = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/SCENARIO_EXECUTION_LEDGER.csv');
const prevPath = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/SCENARIO_EXECUTION_MATRIX.csv');

function parseCsvLine(line) {
  const row = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i+1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      row.push(cur); cur = '';
    } else cur += c;
  }
  row.push(cur);
  return row;
}

const ledgerLines = fs.readFileSync(ledgerPath, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);
const prevLines = fs.readFileSync(prevPath, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);

const prevMap = new Map();
for (let i = 1; i < prevLines.length; i++) {
  const r = parseCsvLine(prevLines[i]);
  if (r && r[0]) {
    prevMap.set(r[0], {
      status: r[10],
      evidence: r[11],
      notes: r[13]
    });
  }
}

let notRunCount = 0;
let matchedCount = 0;
const unmatched = [];

for (let i = 1; i < ledgerLines.length; i++) {
  const r = parseCsvLine(ledgerLines[i]);
  const id = r[0];
  const st = r[14];
  if (st === 'NOT_RUN') {
    notRunCount++;
    if (prevMap.has(id)) {
      matchedCount++;
    } else {
      unmatched.push(id);
    }
  }
}

console.log('Total NOT_RUN in Ledger:', notRunCount);
console.log('Matched in previous stabilization matrix:', matchedCount);
console.log('Unmatched IDs:', unmatched);


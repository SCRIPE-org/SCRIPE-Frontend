const fs = require('fs');

const path = '../docs/hrms/full-system-uat/SCENARIO_EXECUTION_MATRIX.csv';
let content = fs.readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
let lines = content.split('\n');

const validLines = [];
let removed = 0;
for (const line of lines) {
  if (line.includes('===') || line.includes('waiting for navigation') || line.includes('TimeoutError')) {
    removed++;
    continue;
  }
  validLines.push(line);
}

fs.writeFileSync(path, validLines.join('\n'), 'utf8');
console.log(`Cleaned matrix. Removed ${removed} corrupted lines. Total lines now: ${validLines.length}`);


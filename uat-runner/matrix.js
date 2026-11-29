const fs = require('fs');
const path = require('path');

const matrixPath = path.resolve(__dirname, '../../docs/hrms/full-system-uat/SCENARIO_EXECUTION_MATRIX.csv');

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  const header = parseCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const row = {};
    header.forEach((h, idx) => {
      row[h] = values[idx] !== undefined ? values[idx] : '';
    });
    rows.push(row);
  }
  return { header, rows };
}

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let insideQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (insideQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current);
  return values;
}

function escapeCsvValue(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function loadMatrix() {
  let text = fs.readFileSync(matrixPath, 'utf8');
  if (text.charCodeAt(0) === 0xFEFF) {
    text = text.slice(1);
  }
  return parseCsv(text);
}

function saveMatrix({ header, rows }) {
  const outLines = [];
  outLines.push(header.map(escapeCsvValue).join(','));
  for (const r of rows) {
    const line = header.map(h => escapeCsvValue(r[h])).join(',');
    outLines.push(line);
  }
  fs.writeFileSync(matrixPath, outLines.join('\n') + '\n', 'utf8');
}

function updateScenario(id, updates) {
  const matrix = loadMatrix();
  const row = matrix.rows.find(r => r.ID === id);
  if (!row) {
    console.warn(`Scenario ID ${id} not found in matrix!`);
    return false;
  }
  Object.assign(row, updates);
  saveMatrix(matrix);
  return true;
}

function getScenario(id) {
  const matrix = loadMatrix();
  return matrix.rows.find(r => r.ID === id);
}

function getStats() {
  const matrix = loadMatrix();
  const counts = { TOTAL: matrix.rows.length, PASS: 0, FAIL: 0, BLOCKED: 0, NOT_RUN: 0, NOT_APPLICABLE: 0 };
  for (const r of matrix.rows) {
    const status = r.Status || 'NOT_RUN';
    counts[status] = (counts[status] || 0) + 1;
  }
  return counts;
}

module.exports = { loadMatrix, saveMatrix, updateScenario, getScenario, getStats };

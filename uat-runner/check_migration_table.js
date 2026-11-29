const { loadMatrix } = require('./matrix');
const m = loadMatrix();
const fails = m.rows.filter(r => r.Status === 'FAIL');
console.log('FAIL Scenarios count:', fails.length);
fails.forEach(f => console.log(`[${f.ID}] ${f.Category} (${f.Priority}): ${f.IssueID || ''} - ${f.Notes}`));



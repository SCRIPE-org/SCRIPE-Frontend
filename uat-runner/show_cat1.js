const fs = require('fs');
const data = JSON.parse(fs.readFileSync('./uat-runner/all_scenarios_by_category.json', 'utf8'));

['UNKNOWN', 'LEG', 'EMP', 'ORG', 'JOB', 'LIF'].forEach(cat => {
  console.log(`\n=== CATEGORY: ${cat} (${data[cat]?.length || 0}) ===`);
  data[cat]?.forEach(s => {
    console.log(`[${s.id}] (${s.priority}) ${s.scenario} -> ${s.expected} [${s.status}]`);
  });
});


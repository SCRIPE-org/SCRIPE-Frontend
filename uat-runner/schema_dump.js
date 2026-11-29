const fs = require('fs');
const { queryDbJson } = require('./db');

const tables = queryDbJson(`
  SELECT table_name 
  FROM information_schema.tables 
  WHERE table_schema = 'hrms' 
  ORDER BY table_name;
`);

let out = 'Tables in hrms:\n' + tables.map(t => t.table_name).join(', ') + '\n';

for (const t of tables) {
  const cols = queryDbJson(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns 
    WHERE table_schema = 'hrms' AND table_name = '${t.table_name}'
    ORDER BY ordinal_position;
  `);
  out += `\n=== TABLE: ${t.table_name} ===\n`;
  cols.forEach(c => {
    out += `  ${c.column_name} (${c.data_type})\n`;
  });
}

fs.writeFileSync('./uat-runner/schema_dump_utf8.txt', out, 'utf8');
console.log('Saved schema dump to schema_dump_utf8.txt');


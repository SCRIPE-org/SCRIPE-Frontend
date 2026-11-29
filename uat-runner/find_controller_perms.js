const fs = require('fs');
const path = require('path');

const dir = path.resolve(__dirname, '../../SCRIPE-Backend/src/Host/API/Controllers/Hrms');
const files = fs.readdirSync(dir);
const perms = new Set();
const perController = {};

files.forEach(f => {
  if (!f.endsWith('.cs')) return;
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const matches = [...content.matchAll(/PermissionRequired\("([^"]+)"\)/g)];
  perController[f] = matches.map(m => m[1]);
  matches.forEach(m => perms.add(m[1]));
});

console.log('=== ALL PERMISSIONS REQUIRED IN HRMS CONTROLLERS ===');
Array.from(perms).sort().forEach(p => console.log('  ' + p));

console.log('\n=== BY CONTROLLER ===');
for (const [ctrl, pList] of Object.entries(perController)) {
  if (pList.length > 0) {
    console.log(`${ctrl}: ${[...new Set(pList)].join(', ')}`);
  }
}


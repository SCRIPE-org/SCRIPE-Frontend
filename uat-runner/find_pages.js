const fs = require('fs');
const path = require('path');

function findPages(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(f => {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) res = res.concat(findPages(p));
    else if (f === 'page.tsx' && p.includes('hrms')) res.push(p);
  });
  return res;
}

console.log(findPages('./src/app'));


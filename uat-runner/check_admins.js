const { queryDbJson } = require('./db');

const admins = queryDbJson(`
  SELECT id, username, email, tenant_id, is_active, role 
  FROM identity.admins 
  LIMIT 10;
`);
console.log('Admins:', admins);


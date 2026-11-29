const { queryDbJson } = require('./db');

const users = queryDbJson(`
  SELECT id, username, email, tenant_id, is_active 
  FROM identity.users 
  WHERE email ILIKE '%admin%' OR username ILIKE '%admin%'
`);
console.log('Admin users:', users);


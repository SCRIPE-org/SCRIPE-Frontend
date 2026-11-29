const { queryDbJson } = require('./db');

const users = queryDbJson(`
  SELECT id, username, email, tenant_id, is_active 
  FROM identity.users 
  WHERE email ILIKE '%admin%' OR email ILIKE '%ahly%' OR email ILIKE '%falcon%' OR username ILIKE '%admin%'
  LIMIT 20
`);
console.log(users);


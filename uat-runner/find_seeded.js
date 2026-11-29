const { queryDbJson } = require('./db');

const users = queryDbJson(`
  SELECT id, username, email, tenant_id, is_active 
  FROM identity.users 
  WHERE email ILIKE '%ahly.booking%' OR email ILIKE '%seif%' OR email ILIKE '%scripe-dev%'
`);
console.log('Seeded users found:', users);


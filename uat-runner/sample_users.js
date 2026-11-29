const { queryDbJson } = require('./db');

const users = queryDbJson(`
  SELECT id, username, email, tenant_id 
  FROM identity.users 
  LIMIT 10
`);
console.log('Sample users in DB:', users);


const { queryDbJson } = require('./db');

const cols = queryDbJson(`
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_schema = 'identity' AND table_name = 'permissions'
  ORDER BY ordinal_position;
`);
console.log('Permissions columns:', cols);

const perms = queryDbJson(`SELECT * FROM identity.permissions LIMIT 5;`);
console.log('Sample permissions:', perms);


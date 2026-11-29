const { queryDbJson } = require('./db');

const cols = queryDbJson(`
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_schema = 'identity' AND table_name = 'admins'
  ORDER BY ordinal_position;
`);
console.log('Admins columns:', cols);

const admins = queryDbJson(`SELECT * FROM identity.admins LIMIT 5;`);
console.log('Admins data:', admins);


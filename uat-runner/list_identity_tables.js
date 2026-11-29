const { queryDbJson } = require('./db');

const tables = queryDbJson(`
  SELECT table_name 
  FROM information_schema.tables 
  WHERE table_schema = 'identity' 
  ORDER BY table_name;
`);
console.log('Identity tables:', tables);


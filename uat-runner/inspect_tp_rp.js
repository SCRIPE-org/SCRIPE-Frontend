const { queryDbJson } = require('./db');

const tpCols = queryDbJson(`
  SELECT column_name, data_type, is_nullable 
  FROM information_schema.columns 
  WHERE table_schema = 'identity' AND table_name = 'tenant_permissions';
`);
console.log('tenant_permissions cols:', tpCols);

const rpCols = queryDbJson(`
  SELECT column_name, data_type, is_nullable 
  FROM information_schema.columns 
  WHERE table_schema = 'identity' AND table_name = 'role_permissions';
`);
console.log('role_permissions cols:', rpCols);

const sampleTp = queryDbJson(`SELECT * FROM identity.tenant_permissions LIMIT 1;`);
console.log('Sample TP:', sampleTp);


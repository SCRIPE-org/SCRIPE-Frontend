const { queryDbJson } = require('./db');

const falconRoles = queryDbJson(`
  SELECT r.id, r.code, r.name_en, r.tenant_id 
  FROM identity.roles r 
  WHERE r.tenant_id = '1f4d4c15-076b-48f2-be34-de96868bddfc' AND r.is_tenant_super_admin = true;
`);
console.log('Falcon Super Admin role:', falconRoles);


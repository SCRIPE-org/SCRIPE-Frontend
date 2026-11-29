const { queryDbJson } = require('./db');

const adminRoles = queryDbJson(`
  SELECT ar.admin_id, ar.role_id, r.code, r.name_en 
  FROM identity.admin_roles ar
  JOIN identity.roles r ON ar.role_id = r.id
  WHERE ar.admin_id = '1ac0aade-f40c-4df5-b1ba-760ce297b8d7';
`);
console.log('Ahlyadmin roles:', adminRoles);


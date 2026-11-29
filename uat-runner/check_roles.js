const { queryDbJson } = require('./db');

const roles = queryDbJson(`SELECT * FROM identity.roles;`);
console.log('Roles:', roles);

const userRoles = queryDbJson(`
  SELECT u.username, u.email, r.name as role_name, u.tenant_id
  FROM identity.user_roles ur
  JOIN identity.users u ON ur.user_id = u.id
  JOIN identity.roles r ON ur.role_id = r.id
  LIMIT 25;
`);
console.log('User roles:', userRoles);


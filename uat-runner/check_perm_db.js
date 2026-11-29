const { queryDbJson } = require('./db');

const checkSql = `
SELECT r.name as role_name, p.resource, p.action
FROM identity.roles r
JOIN identity.role_permissions rp ON r.id = rp.role_id
JOIN identity.permissions p ON rp.permission_id = p.id
WHERE p.resource = 'hrms-overview' OR p.resource = 'staff-members';
`;

try {
  const perms = queryDbJson(checkSql);
  console.log('Role permissions for hrms-overview/staff-members:', perms);
} catch (err) {
  console.error(err);
}


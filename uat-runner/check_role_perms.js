const { queryDbJson } = require('./db');

const rolePerms = queryDbJson(`
  SELECT p.resource, p.action, p.required_module 
  FROM identity.role_permissions rp
  JOIN identity.permissions p ON rp.permission_id = p.id
  WHERE rp.role_id = '9cbf39cf-a05d-42b5-9a2d-6f84fb08dc59'
  ORDER BY p.resource, p.action;
`);
console.log('Role permissions count:', rolePerms.length);
console.log('HRMS permissions in role:', rolePerms.filter(p => p.required_module === 'Hrms' || p.resource.includes('hrms') || p.resource.includes('staff')));


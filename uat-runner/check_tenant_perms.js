const { queryDbJson } = require('./db');

const tenantPerms = queryDbJson(`
  SELECT count(*) as total,
         count(CASE WHEN p.required_module = 'Hrms' THEN 1 END) as hrms_count
  FROM identity.tenant_permissions tp
  JOIN identity.permissions p ON tp.permission_id = p.id
  WHERE tp.tenant_id = '944caec0-f3fd-454c-878a-da833a3c7c6c';
`);
console.log('Al-Ahly tenant permissions:', tenantPerms);

const hrmsTenantPerms = queryDbJson(`
  SELECT p.resource, p.action 
  FROM identity.tenant_permissions tp
  JOIN identity.permissions p ON tp.permission_id = p.id
  WHERE tp.tenant_id = '944caec0-f3fd-454c-878a-da833a3c7c6c' AND p.required_module = 'Hrms';
`);
console.log('Al-Ahly HRMS tenant permissions:', hrmsTenantPerms);


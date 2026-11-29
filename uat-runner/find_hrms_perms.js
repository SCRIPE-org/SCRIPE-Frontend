const { queryDbJson } = require('./db');

const perms = queryDbJson(`
  SELECT id, resource, action, required_module, name_en 
  FROM identity.permissions 
  WHERE required_module ILIKE '%hrms%' OR resource ILIKE '%hrms%' OR resource ILIKE '%staff%' OR resource ILIKE '%employee%' OR resource ILIKE '%payroll%'
  ORDER BY resource, action;
`);
console.log('HRMS permissions in DB:', JSON.stringify(perms, null, 2));


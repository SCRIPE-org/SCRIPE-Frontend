const { queryDbJson } = require('./db');

const perms = queryDbJson(`
  SELECT id, code, name_en, module 
  FROM identity.permissions 
  WHERE module ILIKE '%hrms%' OR code ILIKE '%hrms%' OR code ILIKE '%staff%'
  LIMIT 50;
`);
console.log('HRMS permissions in DB:', perms);


const { queryDb, queryDbJson } = require('./db');

const requiredPermissions = [
  { resource: 'attendance-records', action: 'approve-overtime' },
  { resource: 'attendance-records', action: 'confirm-absence' },
  { resource: 'attendance-records', action: 'correct' },
  { resource: 'attendance-records', action: 'create' },
  { resource: 'attendance-records', action: 'import' },
  { resource: 'attendance-records', action: 'update' },
  { resource: 'attendance-records', action: 'view' },
  { resource: 'attendance-reports', action: 'view' },
  { resource: 'certifications', action: 'create' },
  { resource: 'certifications', action: 'delete' },
  { resource: 'certifications', action: 'update' },
  { resource: 'certifications', action: 'view' },
  { resource: 'compensation', action: 'manage' },
  { resource: 'compensation', action: 'view' },
  { resource: 'compensation-components', action: 'manage' },
  { resource: 'compensation-components', action: 'view' },
  { resource: 'employee-documents', action: 'create' },
  { resource: 'employee-documents', action: 'delete' },
  { resource: 'employee-documents', action: 'view' },
  { resource: 'employment-contracts', action: 'create' },
  { resource: 'employment-contracts', action: 'update' },
  { resource: 'employment-contracts', action: 'view' },
  { resource: 'employment-records', action: 'create' },
  { resource: 'employment-records', action: 'delete' },
  { resource: 'employment-records', action: 'update' },
  { resource: 'employment-records', action: 'view' },
  { resource: 'hrms-overview', action: 'view' },
  { resource: 'hrms-reports', action: 'view' },
  { resource: 'job-definitions', action: 'create' },
  { resource: 'job-definitions', action: 'delete' },
  { resource: 'job-definitions', action: 'update' },
  { resource: 'job-definitions', action: 'view' },
  { resource: 'job-grades', action: 'create' },
  { resource: 'job-grades', action: 'delete' },
  { resource: 'job-grades', action: 'update' },
  { resource: 'job-grades', action: 'view' },
  { resource: 'leave-balances', action: 'adjust' },
  { resource: 'leave-balances', action: 'view' },
  { resource: 'leave-reports', action: 'view' },
  { resource: 'leave-requests', action: 'approve' },
  { resource: 'leave-requests', action: 'cancel' },
  { resource: 'leave-requests', action: 'create' },
  { resource: 'leave-requests', action: 'reject' },
  { resource: 'leave-requests', action: 'view' },
  { resource: 'leave-types', action: 'manage' },
  { resource: 'leave-types', action: 'view' },
  { resource: 'payroll', action: 'approve' },
  { resource: 'payroll', action: 'calculate' },
  { resource: 'payroll', action: 'view' },
  { resource: 'personal-records', action: 'update' },
  { resource: 'personal-records', action: 'view' },
  { resource: 'public-holidays', action: 'manage' },
  { resource: 'public-holidays', action: 'view' },
  { resource: 'qualifications', action: 'create' },
  { resource: 'qualifications', action: 'delete' },
  { resource: 'qualifications', action: 'update' },
  { resource: 'qualifications', action: 'view' },
  { resource: 'schedule-assignments', action: 'create' },
  { resource: 'schedule-assignments', action: 'delete' },
  { resource: 'schedule-assignments', action: 'update' },
  { resource: 'schedule-assignments', action: 'view' },
  { resource: 'shift-assignments', action: 'create' },
  { resource: 'shift-assignments', action: 'delete' },
  { resource: 'shift-assignments', action: 'update' },
  { resource: 'shift-assignments', action: 'view' },
  { resource: 'shift-templates', action: 'create' },
  { resource: 'shift-templates', action: 'delete' },
  { resource: 'shift-templates', action: 'update' },
  { resource: 'shift-templates', action: 'view' },
  { resource: 'staff-assignments', action: 'create' },
  { resource: 'staff-assignments', action: 'delete' },
  { resource: 'staff-assignments', action: 'update' },
  { resource: 'staff-assignments', action: 'view' },
  { resource: 'staff-availabilities', action: 'create' },
  { resource: 'staff-availabilities', action: 'delete' },
  { resource: 'staff-availabilities', action: 'update' },
  { resource: 'staff-availabilities', action: 'view' },
  { resource: 'staff-competencies', action: 'create' },
  { resource: 'staff-competencies', action: 'delete' },
  { resource: 'staff-competencies', action: 'update' },
  { resource: 'staff-competencies', action: 'view' },
  { resource: 'staff-members', action: 'create' },
  { resource: 'staff-members', action: 'delete' },
  { resource: 'staff-members', action: 'update' },
  { resource: 'staff-members', action: 'view' },
  { resource: 'work-schedules', action: 'create' },
  { resource: 'work-schedules', action: 'delete' },
  { resource: 'work-schedules', action: 'update' },
  { resource: 'work-schedules', action: 'view' }
];

const tenants = [
  '944caec0-f3fd-454c-878a-da833a3c7c6c', // Ahly
  '1f4d4c15-076b-48f2-be34-de96868bddfc'  // Falcon
];

const roles = [
  '9cbf39cf-a05d-42b5-9a2d-6f84fb08dc59', // Ahly SA
  '59129145-3e51-4735-ba6e-bb679fabedb4'  // Falcon SA
];

console.log('Seeding missing HRMS permissions into identity database...');

for (const p of requiredPermissions) {
  // 1. Check or insert into identity.permissions
  let perm = queryDbJson(`SELECT id FROM identity.permissions WHERE resource = '${p.resource}' AND action = '${p.action}';`)[0];
  let permId;
  if (!perm) {
    const insertPermSql = `
      INSERT INTO identity.permissions (
        id, resource, action, default_scope, description_en, description_ar,
        name_en, name_ar, category, required_module, display_order, is_system,
        platform_only, is_deleted, is_active, created_at
      ) VALUES (
        gen_random_uuid(), '${p.resource}', '${p.action}', 'own_tenant',
        '${p.resource} ${p.action}', '${p.resource} ${p.action}',
        '${p.resource} ${p.action}', '${p.resource} ${p.action}',
        'HRMS Management', 'Hrms', 0, true,
        false, false, true, NOW()
      );
    `;
    queryDb(insertPermSql);
    perm = queryDbJson(`SELECT id FROM identity.permissions WHERE resource = '${p.resource}' AND action = '${p.action}';`)[0];
    permId = perm.id;
    console.log(`Inserted permission ${p.resource}.${p.action} -> ${permId}`);
  } else {
    permId = perm.id;
  }

  // 2. Grant to tenants
  for (const tenantId of tenants) {
    const tp = queryDbJson(`SELECT id FROM identity.tenant_permissions WHERE tenant_id = '${tenantId}' AND permission_id = '${permId}';`)[0];
    if (!tp) {
      queryDb(`
        INSERT INTO identity.tenant_permissions (
          id, tenant_id, permission_id, assigned_by, assigned_at, is_active, is_deleted, created_at
        ) VALUES (
          gen_random_uuid(), '${tenantId}', '${permId}', 'baffe2a7-be94-443d-bb28-189914846962', NOW(), true, false, NOW()
        );
      `);
      console.log(`Granted ${p.resource}.${p.action} to tenant ${tenantId}`);
    }
  }

  // 3. Grant to roles
  for (const roleId of roles) {
    const rp = queryDbJson(`SELECT id FROM identity.role_permissions WHERE role_id = '${roleId}' AND permission_id = '${permId}';`)[0];
    if (!rp) {
      queryDb(`
        INSERT INTO identity.role_permissions (
          id, role_id, permission_id, is_active, is_deleted, created_at
        ) VALUES (
          gen_random_uuid(), '${roleId}', '${permId}', true, false, NOW()
        );
      `);
      console.log(`Granted ${p.resource}.${p.action} to role ${roleId}`);
    }
  }
}

console.log('Permission seeding complete!');

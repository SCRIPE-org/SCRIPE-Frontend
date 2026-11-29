const { queryDbJson } = require('./db');

try {
  const rows = queryDbJson(
    "SELECT id, employee_code, full_name, email, is_active, is_deleted, created_at FROM hrms.staff_members WHERE full_name LIKE '%Amina Soliman%' OR email LIKE '%amina.soliman%' ORDER BY created_at ASC"
  );
  console.log('Found records:', rows.length);
  console.log(JSON.stringify(rows, null, 2));
} catch (err) {
  console.error(err);
}

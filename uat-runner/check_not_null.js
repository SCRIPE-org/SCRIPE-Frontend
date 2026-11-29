const { queryDbJson } = require('./db');

const tables = ['job_grades', 'job_definitions', 'employment_contracts', 'staff_personal_records', 'staff_documents', 'shift_templates', 'work_schedules', 'work_schedule_days', 'staff_schedule_assignments', 'leave_types', 'payroll_periods'];


for (const t of tables) {
  const notNullCols = queryDbJson(`
    SELECT column_name, data_type, column_default
    FROM information_schema.columns 
    WHERE table_schema = 'hrms' AND table_name = '${t}' AND is_nullable = 'NO'
    ORDER BY ordinal_position;
  `);
  console.log(`\n=== NOT NULL in ${t} ===`);
  notNullCols.forEach(c => console.log(`  ${c.column_name} (${c.data_type}) DEFAULT: ${c.column_default}`));
}

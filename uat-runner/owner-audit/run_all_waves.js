const { runWave1 } = require('./run_wave1_env_nav');
const { runWave2 } = require('./run_wave2_employees_names');
const { runWaves3To8 } = require('./run_waves_3_to_8');
const { runWave9 } = require('./run_wave9_ui_ux_responsive');
const { runWave10 } = require('./run_wave10_security_tenant');
const { getSummary, saveLedger } = require('./audit_ledger');

async function main() {
  console.log('========================================================================');
  console.log('=== FULL HRMS OWNER BROWSER DEEP AUDIT: SEQUENTIAL EXECUTION RUN ===');
  console.log('========================================================================');

  console.log('\n>>> STAGE 1: Running Wave 1 (Environment, Login, Overview, Legacy)...');
  await runWave1();

  console.log('\n>>> STAGE 2: Running Wave 2 (Employee Core, Full Legal Name, Cache Invalidation)...');
  await runWave2();

  console.log('\n>>> STAGE 3: Running Waves 3 to 8 (Jobs, Org, Contracts, Personal, Attendance, Leaves, Compensation, Payroll)...');
  await runWaves3To8();

  console.log('\n>>> STAGE 4: Running Wave 9 (UI/UX, Responsive, Theming, Arabic RTL)...');
  await runWave9();

  console.log('\n>>> STAGE 5: Running Wave 10 (Security, API Probing, Tenant Isolation)...');
  await runWave10();

  saveLedger();
  console.log('\n========================================================================');
  console.log('=== ALL WAVES COMPLETED SUCCESSFULLY ===');
  console.log('FINAL LEDGER SUMMARY:', getSummary());
  console.log('========================================================================');
}

main().catch(err => {
  console.error('Master Audit Execution Error:', err);
  process.exit(1);
});


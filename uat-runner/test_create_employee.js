const { createBrowserSession, takeScreenshot } = require('./browser');
const { queryDbJson } = require('./db');

(async () => {
  const { browser, page, networkLogs } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/employees...');
  await page.goto('/hrms/employees');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);

  console.log('Opening Add Employee dialog...');
  await page.locator("button:has-text('Add Employee')").first().click();
  await page.waitForTimeout(1000);

  const dialog = page.locator("div[role='dialog']");
  await dialog.locator("input[placeholder*='Layla']").fill('Omar');
  await dialog.locator("input[placeholder*='Haddad']").fill('Farouk');
  await dialog.locator("input[placeholder*='layla.haddad']").fill('omar.farouk.uat@scripe-dev.local');
  await dialog.locator("input[placeholder*='20 100']").fill('+20 100 123 4567');

  // Select branch, department, position, grade, manager
  const selects = dialog.locator('select');
  const count = await selects.count();
  for (let i = 0; i < count; i++) {
    const s = selects.nth(i);
    const options = await s.locator('option').all();
    if (options.length > 1) {
      const val = await options[1].getAttribute('value');
      if (val) await s.selectOption(val);
    }
  }

  // Set hire date
  await dialog.locator("input[type='date']").fill('2026-10-01');

  await takeScreenshot(page, 'add_employee_modal_filled.png');

  console.log('Submitting Add Employee form...');
  const submitBtn = dialog.locator("button[type='submit'], button:has-text('Create Employee'), button:has-text('Add Employee'), button:has-text('Save')").last();
  await submitBtn.click();

  await page.waitForTimeout(4000);
  await takeScreenshot(page, 'WAVE1_03_employee_created.png');

  console.log('--- Network Calls on Employee Submit ---');
  for (const n of networkLogs.filter(n => n.type === 'response' && (n.url.includes('staff-members') || n.url.includes('employees')))) {
    console.log(`[${n.status}] ${n.url}`);
  }

  const staff = queryDbJson(`
    SELECT id, employee_code, first_name, last_name, email, hire_date, tenant_id 
    FROM hrms.staff_members 
    WHERE email = 'omar.farouk.uat@scripe-dev.local';
  `);
  console.log('Newly created employee in DB:', staff);

  await browser.close();
})();


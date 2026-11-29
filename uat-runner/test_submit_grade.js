const { createBrowserSession, takeScreenshot } = require('./browser');
const { queryDbJson } = require('./db');

(async () => {
  const { browser, page, networkLogs } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/job-grades...');
  await page.goto('/hrms/job-grades');
  await page.waitForLoadState('networkidle').catch(() => {});

  console.log('Opening Add Grade dialog...');
  await page.locator("button:has-text('Add Grade')").first().click();
  await page.waitForTimeout(500);

  console.log('Filling Add Grade form...');
  const dialog = page.locator("div[role='dialog']");
  await dialog.locator("input[placeholder*='GR-01']").fill('UAT-GRD-07');
  await dialog.locator("input[type='number']").fill('7');
  await dialog.locator("input[placeholder*='Executive']").fill('Grade 7 - Operations Lead');
  await dialog.locator("textarea").fill('UAT Senior Specialist Grade');

  await takeScreenshot(page, 'WAVE1_01_job_grade_form_filled.png');

  console.log('Submitting Add Grade form...');
  const submitBtn = dialog.locator("button[type='submit'], button:has-text('Save'), button:has-text('Create'), button:has-text('Add Grade')").last();
  await submitBtn.click();

  await page.waitForTimeout(3000);
  await takeScreenshot(page, 'WAVE1_01_job_grade_created.png');

  console.log('--- Network Calls on Submit ---');
  for (const n of networkLogs.filter(n => n.type === 'response' && n.url.includes('job-grades'))) {
    console.log(`[${n.status}] ${n.url}`);
  }

  const dbRows = queryDbJson("SELECT id, code, label, \"order\", tenant_id FROM hrms.job_grades;");
  console.log('hrms.job_grades in DB:', dbRows);

  await browser.close();
})();


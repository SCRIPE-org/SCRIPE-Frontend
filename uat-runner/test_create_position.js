const { createBrowserSession, takeScreenshot } = require('./browser');
const { queryDbJson } = require('./db');

(async () => {
  const { browser, page, networkLogs } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/job-positions...');
  await page.goto('/hrms/job-positions');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);

  console.log('Buttons on /hrms/job-positions:', await page.locator('button').allInnerTexts());

  const addBtn = page.locator("button:has-text('Add Position'), button:has-text('Add Job'), button:has-text('New Position')").first();
  if (await addBtn.isVisible()) {
    await addBtn.click();
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'add_position_modal.png');

    const dialog = page.locator("div[role='dialog']");
    const inputs = await dialog.locator("input, textarea").evaluateAll(elems => elems.map(e => ({ placeholder: e.placeholder, type: e.type })));
    console.log('Position modal inputs:', inputs);

    await dialog.locator("input[placeholder*='ENG-SR']").fill('UAT-ENG-01');
    await dialog.locator("input[placeholder*='Senior Software Engineer']").fill('Lead Operations Engineer');
    await dialog.locator("textarea").fill('UAT Lead Operations Engineer in Cairo');

    const submitBtn = dialog.locator("button[type='submit'], button:has-text('Save'), button:has-text('Create')").last();
    await submitBtn.click();
    await page.waitForTimeout(3000);
  }

  await takeScreenshot(page, 'WAVE1_02_job_position_created.png');

  const positions = queryDbJson("SELECT id, code, title, tenant_id FROM hrms.job_definitions;");
  console.log('hrms.job_definitions in DB:', positions);

  await browser.close();
})();

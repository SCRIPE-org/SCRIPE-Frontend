const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/shift-templates...');
  await page.goto('/hrms/shift-templates');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Shift Templates text:\n', (await page.locator('main').innerText()).slice(0, 500));
  console.log('Shift Templates buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_shift_templates.png');

  console.log('Navigating to /hrms/work-schedules...');
  await page.goto('/hrms/work-schedules');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Work Schedules text:\n', (await page.locator('main').innerText()).slice(0, 500));
  console.log('Work Schedules buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_work_schedules.png');

  await browser.close();
})();


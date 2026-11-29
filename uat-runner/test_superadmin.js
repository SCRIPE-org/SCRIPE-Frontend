const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page, networkLogs, consoleErrors } = await createBrowserSession();
  console.log('Navigating to /login...');
  await page.goto('/login');
  await page.waitForLoadState('networkidle');

  console.log('Logging in as admin-seif@scripe.org...');
  await page.locator('#identifier').fill('admin-seif@scripe.org');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();

  await page.waitForURL(url => url.pathname.includes('/overview'), { timeout: 15000 });
  console.log('Navigated to overview! Now navigating to /hrms...');

  await page.goto('/hrms');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000);

  await takeScreenshot(page, 'superadmin_hrms_overview.png');
  console.log('Current URL:', page.url());

  console.log('--- Network Responses on /hrms ---');
  for (const n of networkLogs.filter(n => n.type === 'response' && n.url.includes('/api/'))) {
    console.log(`${n.url} -> ${n.status} ${n.statusText}`);
  }

  await browser.close();
})();


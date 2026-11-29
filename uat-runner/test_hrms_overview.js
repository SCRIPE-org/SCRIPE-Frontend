const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page, networkLogs, consoleErrors } = await createBrowserSession();
  console.log('Navigating to /login...');
  await page.goto('/login');
  await page.waitForLoadState('networkidle');

  console.log('Logging in as ahly.admin@scripe-dev.local...');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();

  await page.waitForURL(url => url.pathname.includes('/overview'), { timeout: 15000 });
  console.log('Navigated to overview! Now navigating to /hrms...');

  await page.goto('/hrms');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000);

  await takeScreenshot(page, 'ENV-04_ahly_hrms_overview.png');
  console.log('Current URL:', page.url());

  console.log('--- Network Responses on /hrms ---');
  for (const n of networkLogs.filter(n => n.type === 'response' && n.url.includes('/api/'))) {
    console.log(`${n.url} -> ${n.status} ${n.statusText}`);
  }

  console.log('--- Console Errors on /hrms ---');
  console.log(consoleErrors);

  await browser.close();
})();


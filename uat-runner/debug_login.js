const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page, networkLogs, consoleErrors } = await createBrowserSession();
  console.log('Navigating to /login...');
  await page.goto('/login');
  await page.waitForLoadState('networkidle');

  await takeScreenshot(page, 'debug_login_initial.png');

  console.log('Filling form...');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');

  await takeScreenshot(page, 'debug_login_filled.png');

  console.log('Clicking submit...');
  const submitBtn = page.locator("form button[type='submit']").first();
  await submitBtn.click();

  // Wait 5 seconds
  await page.waitForTimeout(5000);

  await takeScreenshot(page, 'debug_login_after_submit.png');
  console.log('Current URL after submit:', page.url());

  console.log('--- Network Responses ---');
  for (const n of networkLogs.filter(n => n.type === 'response')) {
    if (n.url.includes('/api/') || n.url.includes('auth') || n.url.includes('login')) {
      console.log(`${n.method || ''} ${n.url} -> ${n.status} ${n.statusText}`);
    }
  }

  console.log('--- Console Errors ---');
  console.log(consoleErrors);

  await browser.close();
})();


const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page, networkLogs } = await createBrowserSession();
  console.log('Logging in as ahly.admin...');
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms...');
  networkLogs.length = 0; // reset
  await page.goto('/hrms');

  await page.waitForTimeout(5000);
  console.log('Current URL:', page.url());

  console.log('--- All network calls on /hrms ---');
  for (const n of networkLogs) {
    if (n.type === 'response') {
      console.log(`[${n.status}] ${n.url}`);
    }
  }

  await browser.close();
})();


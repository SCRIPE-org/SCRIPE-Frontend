const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  await page.goto('/hrms/employees');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);

  await page.locator("button:has-text('Add Employee')").first().click();
  await page.waitForTimeout(1000);

  const dialog = page.locator("div[role='dialog']");
  const selects = await dialog.locator("select").evaluateAll(elems => {
    return elems.map(e => ({
      name: e.name,
      options: Array.from(e.options).map(o => ({ value: o.value, text: o.text }))
    }));
  });
  console.log('Modal Selects:', JSON.stringify(selects, null, 2));

  await browser.close();
})();


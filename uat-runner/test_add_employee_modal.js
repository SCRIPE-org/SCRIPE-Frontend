const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/employees...');
  await page.goto('/hrms/employees');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);

  console.log('Clicking "Add Employee"...');
  await page.locator("button:has-text('Add Employee')").first().click();
  await page.waitForTimeout(1000);

  await takeScreenshot(page, 'add_employee_modal.png');

  const inputs = await page.locator("div[role='dialog'] input, div[role='dialog'] select, div[role='dialog'] textarea").evaluateAll(elems => {
    return elems.map(e => ({
      id: e.id,
      name: e.name,
      placeholder: e.placeholder,
      type: e.type,
      tagName: e.tagName
    }));
  });
  console.log('Add Employee modal inputs:', inputs);

  await browser.close();
})();


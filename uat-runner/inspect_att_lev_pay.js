const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms/attendance...');
  await page.goto('/hrms/attendance');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Attendance text:\n', (await page.locator('main').innerText()).slice(0, 400));
  console.log('Attendance buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_attendance.png');

  console.log('Navigating to /hrms/leaves...');
  await page.goto('/hrms/leaves');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Leaves text:\n', (await page.locator('main').innerText()).slice(0, 400));
  console.log('Leaves buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_leaves.png');

  console.log('Navigating to /hrms/payroll...');
  await page.goto('/hrms/payroll');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Payroll text:\n', (await page.locator('main').innerText()).slice(0, 400));
  console.log('Payroll buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_payroll.png');

  await browser.close();
})();


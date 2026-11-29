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

  // Find link to Omar Farouk
  const omarRow = page.locator("tr:has-text('Omar'), a:has-text('Omar')").first();
  console.log('Omar row visible:', await omarRow.isVisible());

  const linkHref = await page.locator("a:has-text('Omar Farouk'), a:has-text('Omar')").first().getAttribute('href').catch(() => null);
  console.log('Omar link href:', linkHref);

  if (linkHref) {
    await page.goto(linkHref);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2000);
    console.log('Profile URL:', page.url());
    console.log('Profile tabs visible:', await page.locator("button[role='tab'], a[role='tab'], [role='tablist'] *").allInnerTexts().catch(() => []));
    await takeScreenshot(page, 'WAVE1_04_employee_profile_overview.png');
  }

  await browser.close();
})();


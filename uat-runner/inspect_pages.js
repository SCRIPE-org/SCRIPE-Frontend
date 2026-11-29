const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('--- Inspecting /hrms/job-grades ---');
  await page.goto('/hrms/job-grades');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Job Grades Title/H1:', await page.locator('h1, h2').allInnerTexts());
  console.log('Buttons on Job Grades:', await page.locator('button').allInnerTexts());
  await takeScreenshot(page, 'inspect_job_grades.png');

  console.log('--- Inspecting /hrms/employees ---');
  await page.goto('/hrms/employees');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  console.log('Employees Title/H1:', await page.locator('h1, h2').allInnerTexts());
  console.log('Buttons on Employees:', await page.locator('button').allInnerTexts());
  await takeScreenshot(page, 'inspect_employees.png');

  await browser.close();
})();


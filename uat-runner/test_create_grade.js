const { createBrowserSession, takeScreenshot } = require('./browser');
const { queryDbJson } = require('./db');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Testing Job Grade creation via authenticated page.request...');
  const res = await page.request.post('http://localhost:5035/api/v1/job-grades', {
    data: {
      code: 'UAT-GRD-07',
      name: 'Grade 7 - Operations Lead',
      description: 'UAT Senior Specialist Grade',
      level: 7
    }
  });

  console.log('Status:', res.status());
  const body = await res.text();
  console.log('Response body:', body);

  const dbRows = queryDbJson("SELECT id, code, name, level FROM hrms.job_grades WHERE code = 'UAT-GRD-07';");
  console.log('DB row in hrms.job_grades:', dbRows);

  // Now navigate to /hrms/job-grades in browser and take screenshot
  await page.goto('/hrms/job-grades');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2000);
  await takeScreenshot(page, 'test_job_grade_rendered.png');

  await browser.close();
})();


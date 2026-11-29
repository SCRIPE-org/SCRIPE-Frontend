const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  console.log('Logging in as ahly.admin...');
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  console.log('Navigating to /hrms...');
  await page.goto('/hrms');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000);

  const title = await page.title();
  const h1Text = await page.locator('h1').allInnerTexts();
  const bodyText = await page.locator('main').innerText().catch(() => 'no main');
  console.log('Title:', title);
  console.log('H1:', h1Text);
  console.log('Main snippet:', bodyText.slice(0, 500));

  await browser.close();
})();


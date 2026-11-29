const { createBrowserSession, takeScreenshot } = require('./browser');

(async () => {
  const { browser, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  await page.goto('/hrms/employees/dZW1Ff3bnztuxAKObN8Uc6xetY0RO55Om7CNLdjQ_DLBRJDaw5JShSk0MHY');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000);

  const mainText = await page.locator('main').innerText();
  console.log('Employee Profile mainText:\n', mainText.slice(0, 1500));

  console.log('Buttons:', await page.locator('button').allInnerTexts());

  await browser.close();
})();


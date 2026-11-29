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
  await page.waitForTimeout(2000);

  console.log('Clicking Contracts tab...');
  await page.locator("button:has-text('Contracts')").click();
  await page.waitForTimeout(1000);

  console.log('Contracts tab text:\n', (await page.locator('main').innerText()).slice(0, 1000));
  console.log('Contracts buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_tab_contracts.png');

  console.log('Clicking Personal tab...');
  await page.locator("button:has-text('Personal')").click();
  await page.waitForTimeout(1000);
  console.log('Personal tab text:\n', (await page.locator('main').innerText()).slice(0, 1000));
  console.log('Personal buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_tab_personal.png');

  console.log('Clicking Documents tab...');
  await page.locator("button:has-text('Documents')").click();
  await page.waitForTimeout(1000);
  console.log('Documents tab text:\n', (await page.locator('main').innerText()).slice(0, 1000));
  console.log('Documents buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_tab_documents.png');

  console.log('Clicking Compensation tab...');
  await page.locator("button:has-text('Compensation')").click();
  await page.waitForTimeout(1000);
  console.log('Compensation tab text:\n', (await page.locator('main').innerText()).slice(0, 1000));
  console.log('Compensation buttons:', await page.locator("main button").allInnerTexts());
  await takeScreenshot(page, 'inspect_tab_compensation.png');

  await browser.close();
})();


const { createBrowserSession } = require('./browser');

(async () => {
  const { browser, context, page } = await createBrowserSession();
  await page.goto('/login');
  await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
  await page.locator('#password').fill('P@ssw0rd');
  await page.locator("form button[type='submit']").first().click();
  await page.waitForURL(url => url.pathname.includes('/overview'));

  const cookies = await context.cookies();
  console.log('Cookies:', cookies.map(c => ({ name: c.name, value: c.value.slice(0, 20), domain: c.domain })));

  const storage = await page.evaluate(() => {
    const items = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      items[key] = localStorage.getItem(key)?.slice(0, 30);
    }
    return items;
  });
  console.log('LocalStorage keys:', storage);

  await browser.close();
})();


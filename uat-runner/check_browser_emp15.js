const { createAuditSession } = require('./owner-audit/audit_browser');

async function testBrowser() {
  const { browser, page, loginAs } = await createAuditSession({ headless: true });
  try {
    await loginAs('ahly.admin@scripe-dev.local', 'P@ssw0rd');
    await page.goto('/hrms/employees');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(3000);

    // Get text of all rows
    const rows = await page.locator('table tbody tr').allTextContents();
    console.log('Row count:', rows.length);
    for (const r of rows) {
      if (r.includes('EMP-000015') || r.includes('سيف')) {
        console.log('Found EMP-000015 in Table:');
        console.log(r.replace(/\s+/g, ' ').trim());
      }
    }

    // Now navigate to EMP-000015 profile
    const emp15Row = page.locator('tr:has-text("EMP-000015")').first();
    if (await emp15Row.count() > 0) {
      await emp15Row.locator('a, button').first().click();
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2000);
      console.log('Profile URL:', page.url());

      // Print Overview fields
      const bodyText = await page.locator('main').innerText();
      console.log('--- Overview Highlights ---');
      const lines = bodyText.split('\n').map(l => l.trim()).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.includes('Department') || line.includes('Position') || line.includes('Grade') || line.includes('Manager') || line.includes('Branch')) {
          console.log(`${line} -> ${lines[i+1] || ''}`);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

testBrowser().catch(console.error);

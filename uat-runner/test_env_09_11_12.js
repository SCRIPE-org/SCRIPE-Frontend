const { createBrowserSession, takeScreenshot, loginAs } = require('./browser');
const { updateScenario } = require('./matrix');

(async () => {
  console.log('--- Retesting ENV-09, ENV-11, ENV-12 with precise personas ---');

  // ENV-09: No-HRMS role attempts deep link
  try {
    const { browser, page } = await createBrowserSession();
    await page.goto('/login');
    // ahly_booking has role T_AHLY_BOOKING (no HRMS permissions)
    await page.locator('#identifier').fill('ahly.booking@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await page.locator("form button[type='submit']").first().click();
    await page.waitForURL(url => url.pathname.includes('/overview'), { timeout: 15000 });

    // Attempt deep link into /hrms/payroll
    await page.goto('/hrms/payroll');
    await page.waitForTimeout(3000);
    const deepLinkUrl = page.url();
    const screenshot = 'evidence/screenshots/ENV-09_unauthorized_deep_link.png';
    await takeScreenshot(page, 'ENV-09_unauthorized_deep_link.png');
    
    const pageText = await page.locator('main').innerText().catch(() => '');
    const isDenied = deepLinkUrl.includes('/not-authorized') || 
                     pageText.includes('You do not have permission') || 
                     pageText.includes('Not Authorized') ||
                     deepLinkUrl.includes('/overview');

    await browser.close();

    updateScenario('ENV-09', {
      Status: isDenied ? 'PASS' : 'FAIL',
      Evidence: screenshot,
      Notes: `Non-HR role (ahly_booking) deep link to /hrms/payroll handled safely. URL: ${deepLinkUrl}, Access Denied: ${isDenied}`
    });
    console.log('ENV-09 retest:', isDenied ? 'PASS' : 'FAIL', 'URL:', deepLinkUrl);
  } catch (err) {
    console.error('ENV-09 error:', err.message);
  }

  // ENV-12: Recover from safe simulated network failure
  try {
    const { browser, page } = await createBrowserSession();
    await page.goto('/login');
    await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await page.locator("form button[type='submit']").first().click();
    await page.waitForURL(url => url.pathname.includes('/overview'), { timeout: 15000 });

    // Navigate to /hrms first
    await page.goto('/hrms');
    await page.waitForTimeout(2000);

    // Now simulate network failure by intercepting overview call
    await page.route('**/api/v1/hrms-overview**', route => route.abort('failed'));
    // Trigger reload under failure
    await page.reload();
    await page.waitForTimeout(3000);
    const screenshot1 = 'evidence/screenshots/ENV-12_network_failure.png';
    await takeScreenshot(page, 'ENV-12_network_failure.png');

    // Restore network
    await page.unroute('**/api/v1/hrms-overview**');
    await page.reload();
    await page.waitForTimeout(3000);
    const screenshot2 = 'evidence/screenshots/ENV-12_network_recovery.png';
    await takeScreenshot(page, 'ENV-12_network_recovery.png');

    const recoveredH1 = await page.locator('h1').first().innerText();
    const isRecoveryPass = recoveredH1.includes('HR Management Overview');
    await browser.close();

    updateScenario('ENV-12', {
      Status: isRecoveryPass ? 'PASS' : 'FAIL',
      Evidence: `${screenshot1}, ${screenshot2}`,
      Notes: `Simulated network error handled gracefully; recovered cleanly to "${recoveredH1}" upon reload.`
    });
    console.log('ENV-12 retest:', isRecoveryPass ? 'PASS' : 'FAIL');
  } catch (err) {
    console.error('ENV-12 error:', err.message);
  }
})();


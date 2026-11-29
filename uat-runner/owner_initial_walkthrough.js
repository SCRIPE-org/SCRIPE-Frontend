const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const auditEvidenceDir = path.resolve(__dirname, '../../docs/hrms/full-system-uat/owner-browser-deep-audit/evidence/screenshots');
if (!fs.existsSync(auditEvidenceDir)) fs.mkdirSync(auditEvidenceDir, { recursive: true });

(async () => {
  console.log('--- STARTING INITIAL HRMS LIVE VISIBLE BROWSER WALKTHROUGH ---');
  let browser;
  let isHeaded = true;
  try {
    browser = await chromium.launch({
      headless: false,
      channel: 'chrome',
      slowMo: 80
    });
    console.log('SUCCESS: Launched visible headed Chrome.');
  } catch (err) {
    console.log('HEADED LAUNCH FAILED, FALLING BACK TO HEADLESS:', err.message);
    isHeaded = false;
    browser = await chromium.launch({
      headless: true,
      channel: 'chrome'
    });
  }

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    baseURL: 'http://localhost:3000'
  });

  const page = await context.newPage();

  // Helper screenshot function
  const snap = async (name) => {
    const filename = name.endsWith('.png') ? name : `${name}.png`;
    const targetPath = path.join(auditEvidenceDir, filename);
    await page.screenshot({ path: targetPath, fullPage: true });
    console.log(`[SCREENSHOT CAPTURED]: ${targetPath}`);
    return targetPath;
  };

  try {
    // 1. Login Page
    console.log('1. Navigating to /login...');
    await page.goto('/login');
    await page.waitForLoadState('domcontentloaded');
    await snap('INIT_01_login_page_loaded.png');

    console.log('2. Entering credentials for ahly.admin@scripe-dev.local...');
    await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await snap('INIT_02_login_form_filled.png');

    console.log('3. Submitting login...');
    await page.locator("form button[type='submit']").first().click();
    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 30000 });
    await page.waitForLoadState('networkidle').catch(() => {});
    console.log('Navigated away from /login to:', page.url());
    await snap('INIT_03_authenticated_landing.png');

    // 4. Navigate to HRMS Overview
    console.log('4. Navigating to /hrms...');
    await page.goto('/hrms');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2000);
    await snap('INIT_04_hrms_overview_desktop_dark.png');

    // 5. Navigate to Employees Directory
    console.log('5. Navigating to /hrms/employees...');
    await page.goto('/hrms/employees');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2000);
    await snap('INIT_05_hrms_employees_directory.png');

    // 6. Inspect first employee row and click to open Profile
    const firstRowLink = page.locator('table tbody tr a, table tbody tr td a').first();
    const count = await firstRowLink.count();
    console.log('Found employee profile links count:', count);
    if (count > 0) {
      const linkHref = await firstRowLink.getAttribute('href');
      console.log('Clicking employee profile link:', linkHref);
      await firstRowLink.click();
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2000);
      await snap('INIT_06_hrms_employee_profile.png');
    }

    console.log('--- INITIAL LIVE BROWSER WALKTHROUGH COMPLETED SUCCESSFULLY ---');
  } catch (error) {
    console.error('Walkthrough error:', error);
    await snap('INIT_ERROR_walkthrough_failure.png');
  } finally {
    await browser.close();
  }
})();


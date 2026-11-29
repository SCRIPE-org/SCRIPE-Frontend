const { createAuditSession } = require('./owner-audit/audit_browser');
const path = require('path');
const fs = require('fs');

const BEFORE_DIR = path.resolve(__dirname, '../../docs/hrms/dashboard-remediation/evidence/before');
if (!fs.existsSync(BEFORE_DIR)) fs.mkdirSync(BEFORE_DIR, { recursive: true });

async function captureBaseline() {
  console.log('[BASELINE] Launching browser session...');
  const { browser, page, loginAs } = await createAuditSession({
    headless: true,
    viewport: { width: 1440, height: 900 }
  });

  // Login
  console.log('[BASELINE] Logging in as ahly.admin@scripe-dev.local...');
  await loginAs('ahly.admin@scripe-dev.local', 'P@ssw0rd');

  // Navigate to /hrms
  console.log('[BASELINE] Navigating to /hrms...');
  await page.goto('/hrms');
  await page.waitForTimeout(3000);

  await page.screenshot({ path: path.join(BEFORE_DIR, '01_baseline_dashboard_en_desktop.png'), fullPage: true });
  console.log('[BASELINE] Saved 01_baseline_dashboard_en_desktop.png');

  // Navigate to /hrms/employees to observe sidebar item presence/absence
  console.log('[BASELINE] Navigating to /hrms/employees...');
  await page.goto('/hrms/employees');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(BEFORE_DIR, '02_baseline_sidebar_on_employees.png'), fullPage: true });
  console.log('[BASELINE] Saved 02_baseline_sidebar_on_employees.png');

  // Go back to /hrms
  await page.goto('/hrms');
  await page.waitForTimeout(2000);

  // Switch to Arabic if possible, or toggle HTML dir
  await page.evaluate(() => {
    document.documentElement.setAttribute('dir', 'rtl');
    document.documentElement.setAttribute('lang', 'ar');
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(BEFORE_DIR, '03_baseline_dashboard_ar_desktop.png'), fullPage: true });
  console.log('[BASELINE] Saved 03_baseline_dashboard_ar_desktop.png');

  // Reset dir to ltr for tablet/mobile
  await page.evaluate(() => {
    document.documentElement.setAttribute('dir', 'ltr');
    document.documentElement.setAttribute('lang', 'en');
  });

  // Tablet
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(BEFORE_DIR, '04_baseline_dashboard_tablet.png'), fullPage: true });
  console.log('[BASELINE] Saved 04_baseline_dashboard_tablet.png');

  // Mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(BEFORE_DIR, '05_baseline_dashboard_mobile.png'), fullPage: true });
  console.log('[BASELINE] Saved 05_baseline_dashboard_mobile.png');

  await browser.close();
  console.log('[BASELINE] Baseline capture completed successfully!');
}

captureBaseline().catch(err => {
  console.error('[BASELINE ERROR]', err);
  process.exit(1);
});

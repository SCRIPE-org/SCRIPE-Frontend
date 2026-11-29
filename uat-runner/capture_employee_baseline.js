const { createAuditSession } = require('./owner-audit/audit_browser');
const path = require('path');
const fs = require('fs');

const BEFORE_DIR = path.resolve('D:/Projects/Scripe/SCRIPE/docs/hrms/employee-management-remediation/evidence/before');
if (!fs.existsSync(BEFORE_DIR)) {
  fs.mkdirSync(BEFORE_DIR, { recursive: true });
}

async function captureBaseline() {
  console.log('📸 Starting Employee Management Baseline Evidence Capture...');
  const { browser, page, loginAs } = await createAuditSession({
    headless: true,
    viewport: { width: 1440, height: 900 }
  });

  try {
    console.log('🔑 Logging in as HR Admin...');
    await loginAs('ahly.admin@scripe-dev.local', 'P@ssw0rd');
    await page.waitForTimeout(1500);

    // 1. Directory in English
    console.log('📂 Navigating to /hrms/employees (English)...');
    await page.goto('/hrms/employees');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2000);

    await page.screenshot({
      path: path.join(BEFORE_DIR, '01_baseline_directory_en.png'),
      fullPage: true
    });
    console.log('✅ Captured 01_baseline_directory_en.png');

    // 2. Directory in Arabic (to show English leaks & empty departments)
    console.log('🌐 Switching to Arabic...');
    await page.evaluate(() => {
      localStorage.setItem('scr_lang', 'ar');
      document.cookie = 'scr_lang=ar; path=/; max-age=31536000';
      window.location.reload();
    });
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2500);

    await page.screenshot({
      path: path.join(BEFORE_DIR, '02_baseline_directory_ar_leaks.png'),
      fullPage: true
    });
    console.log('✅ Captured 02_baseline_directory_ar_leaks.png');

    // Reset language back to English for consistent profile testing
    await page.evaluate(() => {
      localStorage.setItem('scr_lang', 'en');
      document.cookie = 'scr_lang=en; path=/; max-age=31536000';
      window.location.reload();
    });
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2000);

    // 3. Find EMP-000015 (Saif Mostafa / سيف مصطفى)
    console.log('🔍 Locating EMP-000015...');
    await page.fill('input[placeholder*="Search"]', 'EMP-000015');
    await page.waitForTimeout(1500);

    const empLink = page.locator('a[href*="/hrms/employees/"]').first();
    if (await empLink.isVisible()) {
      await empLink.click();
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2500);

      // Baseline Overview (showing Primary Department empty & No Position Assigned)
      await page.screenshot({
        path: path.join(BEFORE_DIR, '03_baseline_emp15_profile_overview.png'),
        fullPage: true
      });
      console.log('✅ Captured 03_baseline_emp15_profile_overview.png');

      // Click Employment Tab
      const employmentTab = page.locator('button').filter({ hasText: /Employment|بيانات العمل/i }).first();
      if (await employmentTab.isVisible()) {
        await employmentTab.click();
        await page.waitForTimeout(1000);
        await page.screenshot({
          path: path.join(BEFORE_DIR, '04_baseline_emp15_employment_tab.png'),
          fullPage: true
        });
        console.log('✅ Captured 04_baseline_emp15_employment_tab.png');
      }

      // Click Edit Profile Button
      const editBtn = page.locator('button').filter({ hasText: /Edit Profile|تعديل/i }).first();
      if (await editBtn.isVisible()) {
        await editBtn.click();
        await page.waitForTimeout(1500);
        await page.screenshot({
          path: path.join(BEFORE_DIR, '05_baseline_emp15_edit_modal.png')
        });
        console.log('✅ Captured 05_baseline_emp15_edit_modal.png');

        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    }

    // 4. Check EMP-000003 (Laila Hassan) Documents Tab for National ID / Passport inconsistency
    console.log('📄 Navigating to EMP-000003 for Documents tab check...');
    await page.goto('/hrms/employees');
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(1500);
    await page.fill('input[placeholder*="Search"]', 'EMP-000003');
    await page.waitForTimeout(1500);

    const lailaLink = page.locator('a[href*="/hrms/employees/"]').first();
    if (await lailaLink.isVisible()) {
      await lailaLink.click();
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2000);

      const docsTab = page.locator('button').filter({ hasText: /Documents|الوثائق/i }).first();
      if (await docsTab.isVisible()) {
        await docsTab.click();
        await page.waitForTimeout(1500);
        await page.screenshot({
          path: path.join(BEFORE_DIR, '06_baseline_documents_passport_badge.png'),
          fullPage: true
        });
        console.log('✅ Captured 06_baseline_documents_passport_badge.png');
      }
    }

    console.log('🎉 Baseline evidence capture completed successfully!');
  } catch (err) {
    console.error('❌ Error capturing baseline:', err);
  } finally {
    await browser.close();
  }
}

captureBaseline();

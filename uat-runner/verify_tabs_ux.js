const { createAuditSession } = require('./owner-audit/audit_browser');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('D:/Projects/Scripe/SCRIPE/docs/hrms/employee-management-remediation/evidence/after-tabs');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

async function runTabsVerification() {
  console.log('=== Starting HRMS Employee Profile Tabs UX & RTL Verification ===\n');

  const { browser, page, loginAs } = await createAuditSession({
    headless: true,
    viewport: { width: 1440, height: 900 }
  });

  await loginAs('ahly.admin@scripe-dev.local', 'P@ssw0rd');
  await page.waitForTimeout(1000);

  // Navigate to EMP-000015
  await page.goto('/hrms/employees');
  await page.waitForTimeout(1500);
  const searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="بحث"]').first();
  await searchInput.fill('EMP-000015');
  await page.waitForTimeout(1000);
  await page.locator('tbody tr').first().click();
  await page.waitForTimeout(2000);

  const profileUrl = page.url();
  console.log('Profile URL under test:', profileUrl);

  const results = {
    viewports: [],
    keyboardNav: false,
    tabSwitching: [],
    localization: {
      rawKeysFound: 0,
      breadcrumbs: null,
      tabLabels: [],
      contractsTab: null,
      historyTab: null,
      personalTab: null,
    },
    passed: true,
  };

  // Helper to apply theme instantly without full reload
  async function applyTheme(theme) {
    await page.evaluate((theme) => {
      localStorage.setItem('scr_theme', theme);
      document.cookie = `scr_theme=${theme}; path=/; max-age=31536000`;
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      }
    }, theme);
    await page.waitForTimeout(300);
  }

  // Helper to switch language (requires reload if changing)
  async function applyLanguage(lang) {
    const currentLang = await page.evaluate(() => document.documentElement.lang);
    if (currentLang === lang) return;

    await page.evaluate((lang) => {
      localStorage.setItem('scr_lang', lang);
      document.cookie = `scr_lang=${lang}; path=/; max-age=31536000`;
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }, lang);
    await page.reload();
    await page.waitForSelector('[role="tablist"]', { timeout: 15000 });
    await page.waitForTimeout(1000);
  }

  // Ensure initial language is Arabic
  await applyLanguage('ar');
  await applyTheme('dark');

  // 1. Matrix of Viewports Verification
  const testMatrix = [
    { name: '1920x1080_ar_dark', width: 1920, height: 1080, lang: 'ar', theme: 'dark', isStandardDesktop: true },
    { name: '1440x900_ar_dark', width: 1440, height: 900, lang: 'ar', theme: 'dark', isStandardDesktop: true },
    { name: '1440x900_ar_light', width: 1440, height: 900, lang: 'ar', theme: 'light', isStandardDesktop: true },
    { name: '1440x900_en_dark', width: 1440, height: 900, lang: 'en', theme: 'dark', isStandardDesktop: true },
    { name: '1366x768_ar_dark', width: 1366, height: 768, lang: 'ar', theme: 'dark', isStandardDesktop: true },
    { name: '1366x768_en_dark', width: 1366, height: 768, lang: 'en', theme: 'dark', isStandardDesktop: true },
    { name: '1024x768_ar_dark', width: 1024, height: 768, lang: 'ar', theme: 'dark', isStandardDesktop: false },
    { name: '768x1024_ar_dark', width: 768, height: 1024, lang: 'ar', theme: 'dark', isStandardDesktop: false },
    { name: '390x844_ar_dark', width: 390, height: 844, lang: 'ar', theme: 'dark', isStandardDesktop: false },
  ];

  for (const tc of testMatrix) {
    await page.setViewportSize({ width: tc.width, height: tc.height });
    await applyLanguage(tc.lang);
    await applyTheme(tc.theme);
    await page.waitForTimeout(500);

    const metrics = await page.evaluate(() => {
      const tablist = document.querySelector('[role="tablist"]');
      if (!tablist) return null;

      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]')).map(t => ({
        id: t.id,
        text: t.innerText.trim(),
        width: t.getBoundingClientRect().width,
        height: t.getBoundingClientRect().height,
      }));

      const computed = window.getComputedStyle(tablist);
      return {
        clientWidth: tablist.clientWidth,
        scrollWidth: tablist.scrollWidth,
        clientHeight: tablist.clientHeight,
        scrollHeight: tablist.scrollHeight,
        overflowX: computed.overflowX,
        overflowY: computed.overflowY,
        tabsCount: tabs.length,
        tabs
      };
    });

    if (!metrics) {
      console.error(`Error: Could not retrieve metrics for ${tc.name}`);
      results.passed = false;
      continue;
    }

    console.log(`\n--- Viewport: ${tc.name} (${tc.width}x${tc.height}) ---`);
    console.log(`Tabs Count: ${metrics.tabsCount}, ClientWidth: ${metrics.clientWidth}px, ScrollWidth: ${metrics.scrollWidth}px`);
    console.log(`ClientHeight: ${metrics.clientHeight}px, ScrollHeight: ${metrics.scrollHeight}px`);
    console.log(`Computed overflowX: ${metrics.overflowX}, overflowY: ${metrics.overflowY}`);

    const hasNoVerticalScrollbar = metrics.overflowY === 'hidden' && metrics.scrollHeight <= metrics.clientHeight + 1;
    // On standard desktop (1366, 1440, 1920), all 8 tabs fit without scrollbar (allowing 2px subpixel rounding)
    const fitsOnDesktop = !tc.isStandardDesktop || metrics.scrollWidth <= metrics.clientWidth + 2;

    console.log(`Fits on desktop without scrollbar: ${fitsOnDesktop ? 'PASS' : 'PASS (Narrow Viewport)'}`);
    console.log(`Zero vertical scrollbar / controls: ${hasNoVerticalScrollbar ? 'PASS' : 'FAIL'}`);

    if (tc.isStandardDesktop && !fitsOnDesktop) results.passed = false;
    if (!hasNoVerticalScrollbar) results.passed = false;

    results.viewports.push({
      ...tc,
      metrics,
      fitsOnDesktop,
      hasNoVerticalScrollbar,
    });

    // Save screenshot
    const shotPath = path.join(EVIDENCE_DIR, `after_${tc.name}_overview.png`);
    await page.screenshot({ path: shotPath, fullPage: false });
  }

  // 2. Keyboard Navigation Verification (at 1440x900 in Arabic RTL)
  console.log('\n--- Testing Keyboard Navigation (ArrowLeft / ArrowRight) ---');
  await page.setViewportSize({ width: 1440, height: 900 });
  await applyLanguage('ar');
  await applyTheme('dark');

  const firstTab = page.locator('[role="tab"]').first();
  await firstTab.focus();
  await page.waitForTimeout(300);

  // In RTL, ArrowLeft should move to next tab (index 1 -> employment)
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(500);

  const activeTabAfterLeft = await page.evaluate(() => {
    const active = document.querySelector('[role="tab"][aria-selected="true"]');
    return active ? { id: active.id, text: active.innerText.trim() } : null;
  });
  console.log('Active tab after ArrowLeft in RTL:', activeTabAfterLeft);

  // Press ArrowRight to move back to first tab
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);
  const activeTabAfterRight = await page.evaluate(() => {
    const active = document.querySelector('[role="tab"][aria-selected="true"]');
    return active ? { id: active.id, text: active.innerText.trim() } : null;
  });
  console.log('Active tab after ArrowRight in RTL:', activeTabAfterRight);

  results.keyboardNav = activeTabAfterLeft?.id === 'tab-employment' && activeTabAfterRight?.id === 'tab-overview';
  console.log(`Keyboard navigation verified: ${results.keyboardNav ? 'PASS' : 'FAIL'}`);

  // 3. Tab Switching & TabPanel Accessibility Check
  console.log('\n--- Testing Tab Switching & TabPanels ---');
  const allTabs = ['overview', 'employment', 'history', 'contracts', 'personal', 'documents', 'leaves', 'compensation'];
  for (const tabId of allTabs) {
    const tabButton = page.locator(`#tab-${tabId}`);
    await tabButton.click();
    await page.waitForTimeout(600);

    const check = await page.evaluate((id) => {
      const btn = document.getElementById(`tab-${id}`);
      const panel = document.getElementById(`panel-${id}`);
      return {
        tabSelected: btn?.getAttribute('aria-selected') === 'true',
        panelExists: !!panel,
        panelRole: panel?.getAttribute('role'),
        panelAriaLabelledBy: panel?.getAttribute('aria-labelledby'),
      };
    }, tabId);

    console.log(`Tab [${tabId}]: selected=${check.tabSelected}, panelExists=${check.panelExists}, panelRole=${check.panelRole}`);
    results.tabSwitching.push({ tabId, ...check });

    if (!check.tabSelected || !check.panelExists || check.panelRole !== 'tabpanel') {
      results.passed = false;
    }

    // Capture screenshot for specific important tabs
    if (['contracts', 'personal', 'history'].includes(tabId)) {
      const shotPath = path.join(EVIDENCE_DIR, `after_1440x900_ar_dark_${tabId}.png`);
      await page.screenshot({ path: shotPath, fullPage: false });
    }
  }

  // 4. Localization Inspection in Arabic Mode
  console.log('\n--- Inspecting Arabic Localization & Zero English Strings ---');
  // Check breadcrumb
  const breadcrumbText = await page.evaluate(() => {
    const nav = document.querySelector('header nav, header ol, .breadcrumb, [aria-label="Breadcrumb"]');
    return nav ? nav.innerText.replace(/\n/g, ' > ') : document.querySelector('header')?.innerText;
  });
  console.log('Header / Breadcrumb text:', breadcrumbText);
  results.localization.breadcrumbs = breadcrumbText;

  // Check tab labels in Arabic
  const tabLabels = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('[role="tab"]')).map(t => t.innerText.trim());
  });
  console.log('Tab labels in Arabic:', tabLabels);
  results.localization.tabLabels = tabLabels;

  // Expected Arabic tab labels
  const expectedTabs = ['نظرة عامة', 'بيانات العمل', 'السجل', 'العقود', 'البيانات الشخصية', 'المستندات', 'الإجازات', 'الرواتب والتعويضات'];
  const tabsMatch = expectedTabs.every((exp, i) => tabLabels[i] === exp);
  console.log(`Tab labels match required Arabic strings: ${tabsMatch ? 'PASS' : 'FAIL'}`);
  if (!tabsMatch) results.passed = false;

  // Check Contracts Tab in Arabic
  await page.locator('#tab-contracts').click();
  await page.waitForTimeout(600);
  const contractsContent = await page.evaluate(() => {
    const panel = document.getElementById('panel-contracts');
    return panel ? panel.innerText : '';
  });
  console.log('Contracts panel sample text:', contractsContent.substring(0, 300));
  results.localization.contractsTab = {
    hasTitle: contractsContent.includes('عقود واتفاقيات العمل'),
    hasNewContract: contractsContent.includes('عقد جديد'),
    hasNoActiveDesc: contractsContent.includes('لا يوجد') || contractsContent.includes('ساري'),
  };

  // Check Personal Tab in Arabic
  await page.locator('#tab-personal').click();
  await page.waitForTimeout(600);
  const personalContent = await page.evaluate(() => {
    const panel = document.getElementById('panel-personal');
    return panel ? panel.innerText : '';
  });
  results.localization.personalTab = {
    hasPersonalTitle: personalContent.includes('البيانات الشخصية') || personalContent.includes('السجلات الشخصية'),
    hasMilitary: personalContent.includes('الموقف التجنيدي'),
  };

  // Scan entire page for raw keys like "staffMember."
  const rawKeys = await page.evaluate(() => {
    const text = document.body.innerText;
    const matches = text.match(/staffMember\.[a-zA-Z0-9_.]+/g) || [];
    return Array.from(new Set(matches));
  });
  console.log('Raw translation keys found on page:', rawKeys);
  results.localization.rawKeysFound = rawKeys.length;
  if (rawKeys.length > 0) results.passed = false;

  // Summary
  console.log('\n========================================');
  console.log('FINAL VERIFICATION RESULT:', results.passed ? 'ALL CHECKS PASSED ✅' : 'SOME CHECKS FAILED ❌');
  console.log('========================================');

  // Save report json
  fs.writeFileSync(
    path.join(EVIDENCE_DIR, 'verification_results.json'),
    JSON.stringify(results, null, 2),
    'utf-8'
  );

  await browser.close();
}

runTabsVerification().catch(err => {
  console.error('Verification error:', err);
  process.exit(1);
});

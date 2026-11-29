const { createAuditSession } = require('./owner-audit/audit_browser');
const fs = require('fs');
const path = require('path');

const EVIDENCE_DIR = path.resolve('D:/Projects/Scripe/SCRIPE/docs/hrms/employee-management-remediation/evidence/tabs-before');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

async function inspectTabs() {
  const { browser, page, loginAs } = await createAuditSession({
    headless: true,
    viewport: { width: 1440, height: 900 }
  });

  await loginAs('ahly.admin@scripe-dev.local', 'P@ssw0rd');
  await page.waitForTimeout(1000);

  // Go to EMP-000015
  await page.goto('/hrms/employees');
  await page.waitForTimeout(1500);
  const searchInput = page.locator('input[placeholder*="Search"]').first();
  await searchInput.fill('EMP-000015');
  await page.waitForTimeout(1000);
  await page.locator('tbody tr').first().click();
  await page.waitForTimeout(2500);

  console.log('Profile URL:', page.url());

  const viewports = [
    { name: '1920x1080_en', width: 1920, height: 1080, lang: 'en', rtl: false },
    { name: '1440x900_en', width: 1440, height: 900, lang: 'en', rtl: false },
    { name: '1366x768_en', width: 1366, height: 768, lang: 'en', rtl: false },
    { name: '1440x900_ar', width: 1440, height: 900, lang: 'ar', rtl: true },
    { name: '1366x768_ar', width: 1366, height: 768, lang: 'ar', rtl: true },
    { name: '1024x768_ar', width: 1024, height: 768, lang: 'ar', rtl: true },
    { name: '768x1024_ar', width: 768, height: 1024, lang: 'ar', rtl: true },
    { name: '390x844_ar', width: 390, height: 844, lang: 'ar', rtl: true },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.evaluate(({ lang }) => {
      localStorage.setItem('scr_lang', lang);
      document.cookie = `scr_lang=${lang}; path=/; max-age=31536000`;
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }, { lang: vp.lang });
    await page.reload();
    await page.waitForTimeout(1500);

    // Inspect tab container
    const tabContainerInfo = await page.evaluate(() => {
      const el = document.querySelector('div.border-b.border-nx-line.gap-2.overflow-x-auto') ||
                 document.querySelector('div.flex.border-b.border-nx-line');
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const buttons = Array.from(el.querySelectorAll('button')).map(b => ({
        text: b.innerText.trim(),
        width: b.getBoundingClientRect().width,
        height: b.getBoundingClientRect().height,
      }));
      const totalButtonsWidth = buttons.reduce((acc, b) => acc + b.width, 0);
      return {
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        clientHeight: el.clientHeight,
        scrollHeight: el.scrollHeight,
        overflowX: window.getComputedStyle(el).overflowX,
        overflowY: window.getComputedStyle(el).overflowY,
        buttonsCount: buttons.length,
        totalButtonsWidth,
        buttons
      };
    });

    console.log(`\n--- Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
    console.log('Tab Container Info:', tabContainerInfo);

    const shotPath = path.join(EVIDENCE_DIR, `before_${vp.name}.png`);
    await page.screenshot({ path: shotPath, fullPage: false });
  }

  await browser.close();
}

inspectTabs().catch(console.error);

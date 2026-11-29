const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const SCREENSHOTS_DIR = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/evidence/screenshots');
const TRACES_DIR = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/evidence/traces');
const LOGS_DIR = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/evidence/logs');

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
if (!fs.existsSync(TRACES_DIR)) fs.mkdirSync(TRACES_DIR, { recursive: true });
if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

async function createAuditSession(options = {}) {
  const isHeaded = options.headless !== undefined ? !options.headless : true;
  let browser;
  try {
    browser = await chromium.launch({
      headless: !isHeaded,
      channel: 'chrome',
      slowMo: options.slowMo || 50
    });
  } catch (err) {
    console.warn('[AUDIT] Failed to launch Chrome with channel, trying standard chromium...', err.message);
    browser = await chromium.launch({
      headless: !isHeaded,
      slowMo: options.slowMo || 50
    });
  }

  const viewport = options.viewport || { width: 1440, height: 900 };
  const locale = options.locale || 'en-US';

  const context = await browser.newContext({
    viewport,
    locale,
    baseURL: 'http://localhost:3000',
    colorScheme: options.theme === 'light' ? 'light' : 'dark',
    recordTrace: options.trace ? { dir: TRACES_DIR, screenshots: true, snapshots: true } : undefined
  });

  const page = await context.newPage();
  const networkLogs = [];
  const consoleErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push({ text: msg.text(), location: msg.location() });
    }
  });

  page.on('pageerror', error => {
    consoleErrors.push({ text: error.message, stack: error.stack });
  });

  page.on('response', res => {
    if (res.status() >= 400) {
      networkLogs.push({
        url: res.url(),
        status: res.status(),
        statusText: res.statusText()
      });
    }
  });

  const takeScreenshot = async (name) => {
    const filename = name.endsWith('.png') ? name : `${name}.png`;
    const targetPath = path.join(SCREENSHOTS_DIR, filename);
    await page.screenshot({ path: targetPath, fullPage: true });
    console.log(`[SCREENSHOT]: ${filename}`);
    return targetPath;
  };

  const loginAs = async (email = 'ahly.admin@scripe-dev.local', password = 'P@ssw0rd') => {
    await page.goto('/login');
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#identifier').fill(email);
    await page.locator('#password').fill(password);
    await page.locator("form button[type='submit']").first().click();
    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 30000 });
    await page.waitForLoadState('networkidle').catch(() => {});
  };

  return {
    browser,
    context,
    page,
    takeScreenshot,
    loginAs,
    networkLogs,
    consoleErrors,
    SCREENSHOTS_DIR,
    TRACES_DIR,
    LOGS_DIR
  };
}

module.exports = {
  createAuditSession,
  SCREENSHOTS_DIR,
  TRACES_DIR,
  LOGS_DIR
};


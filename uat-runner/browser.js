const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const screenshotsDir = path.resolve(__dirname, '../../docs/hrms/full-system-uat/evidence/screenshots');
const logsDir = path.resolve(__dirname, '../../docs/hrms/full-system-uat/evidence/logs');

if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

async function createBrowserSession(options = {}) {
  const browser = await chromium.launch({
    headless: options.headless !== undefined ? options.headless : true,
    channel: 'chrome'
  });

  const context = await browser.newContext({
    viewport: options.viewport || { width: 1440, height: 900 },
    locale: options.locale || 'en-US',
    baseURL: 'http://localhost:3000'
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

  page.on('request', req => {
    networkLogs.push({
      time: Date.now(),
      type: 'request',
      url: req.url(),
      method: req.method()
    });
  });

  page.on('response', res => {
    networkLogs.push({
      time: Date.now(),
      type: 'response',
      url: res.url(),
      status: res.status(),
      statusText: res.statusText()
    });
  });

  return { browser, context, page, networkLogs, consoleErrors };
}

async function takeScreenshot(page, filename) {
  const cleanName = filename.endsWith('.png') ? filename : `${filename}.png`;
  const filePath = path.join(screenshotsDir, cleanName);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
}

async function loginAs(page, identifier, password) {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const idInput = page.locator('#identifier');
  const passInput = page.locator('#password');
  const submitBtn = page.locator("form button[type='submit']").first();

  await idInput.fill(identifier);
  await passInput.fill(password);
  await submitBtn.click();

  // Wait until navigated away from /login
  await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 30000 });
  await page.waitForLoadState('networkidle').catch(() => {});
}

module.exports = {
  createBrowserSession,
  takeScreenshot,
  loginAs,
  screenshotsDir,
  logsDir
};


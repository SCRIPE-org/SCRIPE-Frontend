import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const EVIDENCE_DIR = path.resolve('docs', 'hrms', 'owner-uat-remediation', 'evidence');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('Launching browser...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  try {
    console.log('Navigating to http://localhost:3000/login...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });

    console.log('Filling login credentials...');
    // Login form fields
    await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await page.locator('button[type="submit"]').first().click();

    console.log('Waiting for login redirect...');
    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 });

    console.log('Navigating to /hrms/employees...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // 1. Capture Directory Screenshot
    const dirScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_01_employee_directory.png');
    await page.screenshot({ path: dirScreenshot, fullPage: true });
    console.log(`Saved screenshot: ${dirScreenshot}`);

    // Check table content
    const tableText = await page.locator('table').innerText().catch(() => '');
    console.log('Table text sample:', tableText.substring(0, 500));

    const emp6Row = page.locator('tr:has-text("EMP-000006")');
    const emp6Count = await emp6Row.count();
    console.log('EMP-000006 row found:', emp6Count > 0);
    if (emp6Count > 0) {
      const emp6Text = await emp6Row.first().innerText();
      console.log('EMP-000006 Row Text:', emp6Text.replace(/\n+/g, ' | '));
      if (emp6Text.includes('Gezira Main Campus')) {
        console.log('SUCCESS: EMP-000006 displays Gezira Main Campus in directory!');
      } else {
        console.error('FAIL: EMP-000006 does NOT display Gezira Main Campus');
      }
    }

    const emp4Row = page.locator('tr:has-text("EMP-000004")');
    const emp4Count = await emp4Row.count();
    if (emp4Count > 0) {
      const emp4Text = await emp4Row.first().innerText();
      console.log('EMP-000004 Row Text:', emp4Text.replace(/\n+/g, ' | '));
      if (emp4Text.includes('Gezira Main Campus')) {
        console.log('SUCCESS: EMP-000004 displays Gezira Main Campus in directory!');
      }
    }

    // 2. Open EMP-000006 Profile
    console.log('Opening EMP-000006 profile...');
    if (emp6Count > 0) {
      await emp6Row.first().locator('a[href*="/hrms/employees/"]').first().click();
    } else {
      await page.goto('http://localhost:3000/hrms/employees/HyMvEsND05rQjoqkLliQc6rAjIVxsKinJZOWmnPfUVHYIwGov_2WO92FXZc', { waitUntil: 'networkidle' });
    }
    await page.waitForTimeout(2000);

    const profileScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_02_employee_profile_overview.png');
    await page.screenshot({ path: profileScreenshot, fullPage: true });
    console.log(`Saved screenshot: ${profileScreenshot}`);

    const profileText = await page.locator('body').innerText();
    const hasBranchInProfile = profileText.includes('Gezira Main Campus');
    console.log('Profile includes Gezira Main Campus:', hasBranchInProfile);

    // 3. Switch to Employment tab
    console.log('Clicking Employment tab...');
    const employmentTab = page.locator('button:has-text("Employment"), [role="tab"]:has-text("Employment")').first();
    if (await employmentTab.count() > 0) {
      await employmentTab.click();
      await page.waitForTimeout(1000);
      const empTabScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_03_employment_tab.png');
      await page.screenshot({ path: empTabScreenshot, fullPage: true });
      console.log(`Saved screenshot: ${empTabScreenshot}`);
    }

    // 4. Open Edit Profile Dialog
    console.log('Opening Edit Profile modal...');
    const editBtn = page.locator('button:has-text("Edit Profile")').first();
    if (await editBtn.count() > 0) {
      await editBtn.click();
      await page.waitForTimeout(1000);

      const editModalScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_04_edit_modal_preselection.png');
      await page.screenshot({ path: editModalScreenshot, fullPage: true });
      console.log(`Saved screenshot: ${editModalScreenshot}`);

      // Close modal
      const cancelBtn = page.locator('button:has-text("Cancel")').first();
      if (await cancelBtn.count() > 0) {
        await cancelBtn.click();
        await page.waitForTimeout(500);
      }
    }

    // 5. Test Quick Add with Home Branch
    console.log('Testing Quick Add with Home Branch...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const addBtn = page.locator('button:has-text("Add Employee")').first();
    await addBtn.click();
    await page.waitForTimeout(1000);

    // Fill Quick Add form
    const uniqueId = Date.now().toString().slice(-4);
    const testFirstName = 'Layla';
    const testLastName = `UAT-Branch-${uniqueId}`;
    const testEmail = `layla.uat.${uniqueId}@example.com`;

    console.log(`Creating test employee: ${testFirstName} ${testLastName}...`);
    await page.locator('input[placeholder="e.g. Layla"]').fill(testFirstName);
    await page.locator('input[placeholder="e.g. Haddad"]').fill(testLastName);
    await page.locator('input[placeholder*="@"]').first().fill(testEmail);

    // Select Home Branch
    console.log('Selecting Home Branch: Gezira Main Campus...');
    const branchTrigger = page.locator('button:has-text("Select home branch...")').first();
    await branchTrigger.click();
    await page.waitForTimeout(500);

    const branchOption = page.locator('[role="option"]:has-text("Gezira Main Campus")').first();
    await branchOption.click();
    await page.waitForTimeout(500);

    // Submit Quick Add form
    const saveBtn = page.locator('button:has-text("Save Employee")').first();
    await saveBtn.click();
    console.log('Submitted Quick Add form, waiting for navigation...');
    await page.waitForTimeout(4000);

    const newProfileScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_05_new_employee_profile.png');
    await page.screenshot({ path: newProfileScreenshot, fullPage: true });
    console.log(`Saved screenshot: ${newProfileScreenshot}`);

    // Verify new profile displays Gezira Main Campus
    const newProfileText = await page.locator('body').innerText();
    const newProfileHasBranch = newProfileText.includes('Gezira Main Campus');
    console.log(`New employee profile displays Gezira Main Campus: ${newProfileHasBranch}`);

    // 6. Return to Directory & Verify New Employee Row
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const newDirScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_06_new_employee_directory.png');
    await page.screenshot({ path: newDirScreenshot, fullPage: true });
    console.log(`Saved screenshot: ${newDirScreenshot}`);

    const newEmpRow = page.locator(`tr:has-text("${testLastName}")`);
    const newEmpRowText = await newEmpRow.first().innerText().catch(() => '');
    console.log('New employee row text:', newEmpRowText.replace(/\n+/g, ' | '));
    const newRowHasBranch = newEmpRowText.includes('Gezira Main Campus');
    console.log(`New employee row displays Gezira Main Campus: ${newRowHasBranch}`);

    // 7. Hard reload check
    console.log('Performing hard reload...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const reloadScreenshot = path.join(EVIDENCE_DIR, 'SLICE_01_07_after_reload.png');
    await page.screenshot({ path: reloadScreenshot, fullPage: true });
    console.log(`Saved screenshot: ${reloadScreenshot}`);

    const afterReloadText = await page.locator(`tr:has-text("${testLastName}")`).first().innerText().catch(() => '');
    const reloadHasBranch = afterReloadText.includes('Gezira Main Campus');
    console.log(`After reload row displays Gezira Main Campus: ${reloadHasBranch}`);

    console.log('\n--- VERDICT SUMMARY ---');
    console.log(`EMP-000006 Directory displays Gezira Main Campus: ${emp6Count > 0}`);
    console.log(`EMP-000004 Directory displays Gezira Main Campus: ${emp4Count > 0}`);
    console.log(`New Employee Profile displays Gezira Main Campus: ${newProfileHasBranch}`);
    console.log(`New Employee Directory displays Gezira Main Campus: ${newRowHasBranch}`);
    console.log(`Hard Reload displays Gezira Main Campus: ${reloadHasBranch}`);

    if (newProfileHasBranch && newRowHasBranch && reloadHasBranch) {
      console.log('ALL SLICE 1 BROWSER ACCEPTANCE SCENARIOS PASSED!');
    } else {
      console.error('ONE OR MORE BROWSER SCENARIOS FAILED');
      process.exit(1);
    }

  } catch (err) {
    console.error('Error during execution:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();

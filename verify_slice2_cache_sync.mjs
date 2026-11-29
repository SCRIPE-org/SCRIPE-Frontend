import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const EVIDENCE_DIR = path.resolve('docs', 'hrms', 'owner-uat-remediation', 'evidence');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('=== STARTING SLICE 2 CACHE SYNCHRONIZATION VERIFICATION ===\n');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  try {
    // 1. Login
    console.log('1. Logging in to SCRIPE...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 });
    console.log('Logged in successfully.\n');

    // 2. Open Directory
    console.log('2. Opening Employee Directory (/hrms/employees)...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // 3. Quick Add a new employee
    console.log('3. Quick Adding new fictional employee: "ليلى محمود مصطفى السعيد"...');
    await page.locator('button:has-text("Add Employee")').first().click();
    await page.waitForTimeout(1000);

    const initialName = 'ليلى محمود مصطفى السعيد';
    await page.locator('input[placeholder*="أحمد محمد عبد الرحمن السيد"]').fill(initialName);
    await page.locator('input[type="email"]').fill('layla.sync.test@scripe-dev.local');
    await page.locator('input[type="tel"]').fill('+20 102 345 6789');

    // Select Home Branch: Gezira Main Campus
    const branchTrigger = page.locator('button[role="combobox"]:has-text("Select home branch")').first();
    await branchTrigger.click();
    await page.waitForTimeout(500);
    await page.locator('[role="option"]:has-text("Gezira Main Campus")').first().click();
    await page.waitForTimeout(500);

    // Submit Quick Add
    await page.locator('div[role="dialog"] button:has-text("Add Employee"), div[role="dialog"] button[type="submit"]').last().click();
    await page.waitForURL(url => url.pathname.includes('/hrms/employees/'), { timeout: 15000 });
    await page.waitForTimeout(2000);

    const createdProfileShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_01_created_profile.png');
    await page.screenshot({ path: createdProfileShot, fullPage: true });
    console.log(`Saved screenshot: ${createdProfileShot}`);

    const profileHeaderInitial = await page.locator('h1').innerText();
    console.log(`Profile header: "${profileHeaderInitial}" (expected: "${initialName}")`);
    if (!profileHeaderInitial.includes(initialName)) {
      throw new Error(`Profile header did not display initial name "${initialName}"`);
    }

    // 4. Click "Back to Directory" without refreshing
    console.log('\n4. Clicking "Back to Directory" (NO BROWSER REFRESH)...');
    await page.locator('button:has-text("Back to Directory")').first().click();
    await page.waitForURL(url => url.pathname === '/hrms/employees', { timeout: 10000 });
    await page.waitForTimeout(1000);

    const dirInitSyncShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_02_directory_initial_sync.png');
    await page.screenshot({ path: dirInitSyncShot, fullPage: true });
    console.log(`Saved screenshot: ${dirInitSyncShot}`);

    let tableContent = await page.locator('table').innerText();
    if (!tableContent.includes(initialName)) {
      throw new Error(`Directory table does not contain "${initialName}" immediately after creation!`);
    }
    console.log(`CONFIRMED: Directory contains "${initialName}" immediately upon return!`);

    // 5. SCENARIO A: Profile to Directory Edit & Sync Without Refresh
    console.log('\n5. SCENARIO A: Opening profile to edit Full Legal Name...');
    const employeeRow = page.locator(`tr:has-text("${initialName}")`).first();
    await employeeRow.locator('a[href*="/hrms/employees/"]').first().click();
    await page.waitForURL(url => url.pathname.includes('/hrms/employees/'), { timeout: 10000 });
    await page.waitForTimeout(1500);

    console.log('Clicking "Edit Profile"...');
    await page.locator('button:has-text("Edit Profile")').first().click();
    await page.waitForTimeout(800);

    const updatedNameA = 'ليلى محمود مصطفى الشافعي';
    console.log(`Updating Full Legal Name from "${initialName}" to "${updatedNameA}"...`);
    const editInput = page.locator('#edit-full-name');
    await editInput.fill(updatedNameA);

    console.log('Saving changes in Edit Profile modal...');
    await page.locator('div[role="dialog"] button:has-text("Save Changes")').click();
    await page.waitForTimeout(2000);

    const profileHeaderUpdatedA = await page.locator('h1').innerText();
    console.log(`Profile header after edit: "${profileHeaderUpdatedA}"`);
    if (!profileHeaderUpdatedA.includes(updatedNameA)) {
      throw new Error(`Profile header did not update to "${updatedNameA}"`);
    }

    console.log('Navigating Back to Directory (NO BROWSER REFRESH)...');
    await page.locator('button:has-text("Back to Directory")').first().click();
    await page.waitForURL(url => url.pathname === '/hrms/employees', { timeout: 10000 });
    await page.waitForTimeout(1000);

    const dirAfterEditShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_03_directory_after_edit_no_refresh.png');
    await page.screenshot({ path: dirAfterEditShot, fullPage: true });
    console.log(`Saved screenshot: ${dirAfterEditShot}`);

    tableContent = await page.locator('table').innerText();
    const hasUpdatedA = tableContent.includes(updatedNameA);
    const hasOldA = tableContent.includes(initialName);
    console.log(` - Table contains updated name "${updatedNameA}": ${hasUpdatedA}`);
    console.log(` - Table contains old name "${initialName}": ${hasOldA}`);

    if (!hasUpdatedA) {
      throw new Error(`FAILURE: Directory displays stale data! Expected "${updatedNameA}" without browser refresh.`);
    }
    console.log('SUCCESS SCENARIO A: Directory displayed updated name immediately without manual refresh!');

    // 6. SCENARIO B: Search Synchronization
    console.log('\n6. SCENARIO B: Testing Search Synchronization...');
    const searchInput = page.locator('input[placeholder*="Search by code or name"]');
    
    // Search with new fragment: "الشافعي"
    console.log('Searching by new name fragment: "الشافعي"...');
    await searchInput.fill('الشافعي');
    await page.waitForTimeout(1000);

    const searchNewShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_04_search_new_fragment.png');
    await page.screenshot({ path: searchNewShot, fullPage: true });
    console.log(`Saved screenshot: ${searchNewShot}`);

    const searchNewText = await page.locator('table').innerText();
    if (!searchNewText.includes(updatedNameA)) {
      throw new Error(`FAILURE: Search by new fragment "الشافعي" did not find "${updatedNameA}"!`);
    }
    console.log(`SUCCESS: Search by "الشافعي" correctly returned "${updatedNameA}".`);

    // Search with old fragment: "السعيد"
    console.log('Searching by old name fragment: "السعيد" (should NOT match)...');
    await searchInput.fill('');
    await page.waitForTimeout(500);
    await searchInput.fill('السعيد');
    await page.waitForTimeout(1000);

    const searchOldShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_05_search_old_fragment_no_stale.png');
    await page.screenshot({ path: searchOldShot, fullPage: true });
    console.log(`Saved screenshot: ${searchOldShot}`);

    const searchOldText = await page.locator('body').innerText();
    const staleFound = searchOldText.includes('layla.sync.test@scripe-dev.local');
    if (staleFound) {
      throw new Error('FAILURE: Old name fragment "السعيد" still returned the employee from stale cache!');
    }
    console.log('SUCCESS SCENARIO B: Old name fragment did not return employee. Stale client cache eliminated.');

    // Clear search
    await searchInput.fill('');
    await page.waitForTimeout(1000);

    // 7. SCENARIO C: Repeated Editing
    console.log('\n7. SCENARIO C: Repeated Editing (Updating the same employee a second time)...');
    const employeeRow2 = page.locator(`tr:has-text("${updatedNameA}")`).first();
    await employeeRow2.locator('a[href*="/hrms/employees/"]').first().click();
    await page.waitForURL(url => url.pathname.includes('/hrms/employees/'), { timeout: 10000 });
    await page.waitForTimeout(1500);

    await page.locator('button:has-text("Edit Profile")').first().click();
    await page.waitForTimeout(800);

    const updatedNameC = 'ليلى محمود مصطفى النجار';
    console.log(`Updating Full Legal Name again to: "${updatedNameC}"...`);
    await page.locator('#edit-full-name').fill(updatedNameC);

    await page.locator('div[role="dialog"] button:has-text("Save Changes")').click();
    await page.waitForTimeout(2000);

    console.log('Navigating Back to Directory (NO BROWSER REFRESH)...');
    await page.locator('button:has-text("Back to Directory")').first().click();
    await page.waitForURL(url => url.pathname === '/hrms/employees', { timeout: 10000 });
    await page.waitForTimeout(1000);

    const repeatedEditShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_06_repeated_edit_sync.png');
    await page.screenshot({ path: repeatedEditShot, fullPage: true });
    console.log(`Saved screenshot: ${repeatedEditShot}`);

    tableContent = await page.locator('table').innerText();
    if (!tableContent.includes(updatedNameC)) {
      throw new Error(`FAILURE SCENARIO C: Repeated update to "${updatedNameC}" was not reflected in Directory!`);
    }
    console.log(`SUCCESS SCENARIO C: Repeated update "${updatedNameC}" reflected immediately without refresh!`);

    // 8. SCENARIO D: Hard Refresh Persistence
    console.log('\n8. SCENARIO D: Performing HARD BROWSER RELOAD (F5)...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const reloadShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_07_directory_after_hard_reload.png');
    await page.screenshot({ path: reloadShot, fullPage: true });
    console.log(`Saved screenshot: ${reloadShot}`);

    tableContent = await page.locator('table').innerText();
    if (!tableContent.includes(updatedNameC)) {
      throw new Error(`FAILURE SCENARIO D: Updated name "${updatedNameC}" disappeared after reload!`);
    }
    console.log(`SUCCESS SCENARIO D: Name "${updatedNameC}" persisted across hard page reload!`);

    // 9. SCENARIO E: Regression & Legacy Employee Preservation
    console.log('\n9. SCENARIO E: Verifying legacy owner test employees are intact...');
    const hasEmp4 = tableContent.includes('EMP-000004') || tableContent.includes('Mohamed Emad');
    const hasEmp6 = tableContent.includes('EMP-000006') || tableContent.includes('Ahmed HRMS-UAT');
    console.log(` - EMP-000004 (Mohamed Emad): ${hasEmp4 ? 'PRESENT' : 'MISSING'}`);
    console.log(` - EMP-000006 (Ahmed HRMS-UAT): ${hasEmp6 ? 'PRESENT' : 'MISSING'}`);

    const legacyShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_08_legacy_employees_intact.png');
    await page.screenshot({ path: legacyShot, fullPage: true });
    console.log(`Saved screenshot: ${legacyShot}`);

    if (!hasEmp4 || !hasEmp6) {
      throw new Error('FAILURE SCENARIO E: Legacy employee rows missing or damaged!');
    }
    console.log('SUCCESS SCENARIO E: All legacy records intact and functional.');

    console.log('\n=== ALL SLICE 2 CACHE SYNCHRONIZATION TESTS PASSED WITH 100% SUCCESS ===\n');

  } catch (error) {
    console.error('Error during Slice 2 cache sync verification:', error);
    const errShot = path.join(EVIDENCE_DIR, 'SLICE_02_RETEST_ERROR.png');
    await page.screenshot({ path: errShot, fullPage: true }).catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

run();


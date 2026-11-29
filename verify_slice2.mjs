import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const EVIDENCE_DIR = path.resolve('docs', 'hrms', 'owner-uat-remediation', 'evidence');
if (!fs.existsSync(EVIDENCE_DIR)) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function run() {
  console.log('Launching browser for Slice 2 verification...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();

  try {
    console.log('1. Logging in to SCRIPE...');
    await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await page.locator('#identifier').fill('ahly.admin@scripe-dev.local');
    await page.locator('#password').fill('P@ssw0rd');
    await page.locator('button[type="submit"]').first().click();

    await page.waitForURL(url => !url.pathname.includes('/login'), { timeout: 15000 });
    console.log('Logged in successfully.');

    console.log('2. Navigating to Employee Directory (/hrms/employees)...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Initial directory screenshot
    const dirInitial = path.join(EVIDENCE_DIR, 'SLICE_02_00_directory_initial.png');
    await page.screenshot({ path: dirInitial, fullPage: true });
    console.log(`Saved initial directory screenshot: ${dirInitial}`);

    // Verify existing employees are visible and intact
    const dirInitialText = await page.locator('table').innerText().catch(() => '');
    console.log('Existing employees in directory:');
    ['EMP-000001', 'EMP-000004', 'EMP-000006'].forEach(code => {
      const found = dirInitialText.includes(code);
      console.log(` - ${code}: ${found ? 'PRESENT' : 'NOT FOUND'}`);
    });

    // 3. Test Quick Add with 4-Part Arabic Full Legal Name
    console.log('3. Opening Quick Add Employee modal for 4-part Arabic name...');
    await page.locator('button:has-text("Add Employee")').first().click();
    await page.waitForTimeout(1000);

    const arabicName = 'أحمد محمد عبد الرحمن السيد';
    console.log(`Entering Full Legal Name: "${arabicName}"...`);
    
    // Fill Full Legal Name
    const fullNameInput = page.locator('input[placeholder*="أحمد محمد عبد الرحمن السيد"]');
    await fullNameInput.fill(arabicName);
    
    // Fill Email
    const emailInput = page.locator('input[type="email"]');
    await emailInput.fill('ahmed.sayed@scripe-dev.local');

    // Fill Phone
    const phoneInput = page.locator('input[type="tel"]');
    await phoneInput.fill('+20 101 234 5678');

    // Select Home Branch: Gezira Main Campus
    console.log('Selecting Home Branch...');
    const branchTrigger = page.locator('button[role="combobox"]:has-text("Select home branch")').first();
    await branchTrigger.click();
    await page.waitForTimeout(500);
    const geziraItem = page.locator('[role="option"]:has-text("Gezira Main Campus")').first();
    await geziraItem.click();
    await page.waitForTimeout(500);

    // Capture Quick Add modal screenshot with Arabic input
    const modalArabicScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_01_quick_add_arabic_modal.png');
    await page.screenshot({ path: modalArabicScreenshot });
    console.log(`Saved Quick Add Arabic modal screenshot: ${modalArabicScreenshot}`);

    // Submit
    console.log('Submitting new Arabic employee...');
    await page.locator('div[role="dialog"] button:has-text("Add Employee"), div[role="dialog"] button[type="submit"]').last().click();

    // Wait for redirect to employee profile
    console.log('Waiting for redirect to profile...');
    await page.waitForURL(url => url.pathname.includes('/hrms/employees/'), { timeout: 15000 });
    await page.waitForTimeout(2000);

    const arabicProfileScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_02_arabic_4part_profile.png');
    await page.screenshot({ path: arabicProfileScreenshot, fullPage: true });
    console.log(`Saved Arabic profile screenshot: ${arabicProfileScreenshot}`);

    const arabicProfileHeader = await page.locator('h1').innerText().catch(() => '');
    console.log(`Profile Header Name: "${arabicProfileHeader}"`);
    if (arabicProfileHeader.includes(arabicName)) {
      console.log('PASS: Arabic 4-part name rendered accurately in Profile Header!');
    } else {
      console.error(`FAIL: Profile header expected "${arabicName}" but got "${arabicProfileHeader}"`);
    }

    // 4. Test Quick Add with English Full Legal Name
    console.log('4. Navigating back to directory and adding English employee...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    await page.locator('button:has-text("Add Employee")').first().click();
    await page.waitForTimeout(1000);

    const englishName = 'Alexander James Wellington';
    console.log(`Entering Full Legal Name: "${englishName}"...`);
    await page.locator('input[placeholder*="أحمد محمد عبد الرحمن السيد"]').fill(englishName);
    await page.locator('input[type="email"]').fill('alex.wellington@scripe-dev.local');

    // Select Home Branch: Gezira Main Campus
    const branchTrigger2 = page.locator('button[role="combobox"]:has-text("Select home branch")').first();
    await branchTrigger2.click();
    await page.waitForTimeout(500);
    await page.locator('[role="option"]:has-text("Gezira Main Campus")').first().click();
    await page.waitForTimeout(500);

    // Submit
    await page.locator('div[role="dialog"] button:has-text("Add Employee"), div[role="dialog"] button[type="submit"]').last().click();
    await page.waitForURL(url => url.pathname.includes('/hrms/employees/'), { timeout: 15000 });
    await page.waitForTimeout(2000);

    const englishProfileScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_03_english_fullname_profile.png');
    await page.screenshot({ path: englishProfileScreenshot, fullPage: true });
    console.log(`Saved English profile screenshot: ${englishProfileScreenshot}`);

    const englishProfileHeader = await page.locator('h1').innerText().catch(() => '');
    console.log(`English Profile Header: "${englishProfileHeader}"`);

    // 5. Test Edit Profile Modal with Full Legal Name
    console.log('5. Testing Edit Profile modal with Full Legal Name...');
    const editBtn = page.locator('button:has-text("Edit Profile")').first();
    await editBtn.click();
    await page.waitForTimeout(1000);

    const editModalScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_04_edit_profile_modal.png');
    await page.screenshot({ path: editModalScreenshot });
    console.log(`Saved Edit Profile modal screenshot: ${editModalScreenshot}`);

    // Verify input contains current name and change to mixed-script
    const editFullNameInput = page.locator('#edit-full-name');
    const currentEditVal = await editFullNameInput.inputValue();
    console.log(`Edit modal initial Full Legal Name: "${currentEditVal}"`);

    const mixedName = 'Alexander فاروق Wellington';
    console.log(`Updating Full Legal Name to mixed-script: "${mixedName}"...`);
    await editFullNameInput.fill(mixedName);

    // Save changes
    await page.locator('div[role="dialog"] button:has-text("Save Changes")').click();
    await page.waitForTimeout(2000);

    const mixedProfileScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_05_mixed_script_profile.png');
    await page.screenshot({ path: mixedProfileScreenshot, fullPage: true });
    console.log(`Saved mixed-script profile screenshot: ${mixedProfileScreenshot}`);

    const updatedProfileHeader = await page.locator('h1').innerText().catch(() => '');
    console.log(`Updated Profile Header: "${updatedProfileHeader}"`);

    // 6. Navigate to Directory and verify Directory table
    console.log('6. Navigating to Employee Directory to verify table and search...');
    await page.goto('http://localhost:3000/hrms/employees', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const dirWithNew = path.join(EVIDENCE_DIR, 'SLICE_02_06_directory_with_fullnames.png');
    await page.screenshot({ path: dirWithNew, fullPage: true });
    console.log(`Saved directory with full names screenshot: ${dirWithNew}`);

    const dirFullText = await page.locator('table').innerText().catch(() => '');
    console.log('Verifying all employees in Directory:');
    console.log(' - أحمد محمد عبد الرحمن السيد:', dirFullText.includes('أحمد محمد عبد الرحمن السيد') ? 'FOUND' : 'MISSING');
    console.log(' - Alexander فاروق Wellington:', dirFullText.includes('Alexander فاروق Wellington') ? 'FOUND' : 'MISSING');
    console.log(' - EMP-000004 (Mohamed Emad):', dirFullText.includes('Mohamed Emad') ? 'FOUND' : 'MISSING');
    console.log(' - EMP-000006 (Ahmed HRMS-UAT):', dirFullText.includes('Ahmed HRMS-UAT') ? 'FOUND' : 'MISSING');

    // 7. Test Search by Arabic name fragment: "عبد الرحمن"
    console.log('7. Testing search by Arabic fragment: "عبد الرحمن"...');
    const searchInput = page.locator('input[placeholder*="Search by code or name"]');
    await searchInput.fill('عبد الرحمن');
    await page.waitForTimeout(1000);

    const searchArabicScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_07_search_arabic_fragment.png');
    await page.screenshot({ path: searchArabicScreenshot, fullPage: true });
    console.log(`Saved Arabic fragment search screenshot: ${searchArabicScreenshot}`);

    const searchArabicText = await page.locator('table').innerText().catch(() => '');
    const arabicFound = searchArabicText.includes('أحمد محمد عبد الرحمن السيد');
    console.log('Arabic fragment search result contains employee:', arabicFound);

    // 8. Test Search by English fragment: "Wellington"
    console.log('8. Testing search by English fragment: "Wellington"...');
    await searchInput.fill('');
    await page.waitForTimeout(500);
    await searchInput.fill('Wellington');
    await page.waitForTimeout(1000);

    const searchEnglishScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_08_search_english_fragment.png');
    await page.screenshot({ path: searchEnglishScreenshot, fullPage: true });
    console.log(`Saved English fragment search screenshot: ${searchEnglishScreenshot}`);

    const searchEnglishText = await page.locator('table').innerText().catch(() => '');
    const englishFound = searchEnglishText.includes('Alexander فاروق Wellington');
    console.log('English fragment search result contains employee:', englishFound);

    console.log('\n--- SLICE 2 VERIFICATION COMPLETE ---');

  } catch (error) {
    console.error('Error during Slice 2 verification:', error);
    const errScreenshot = path.join(EVIDENCE_DIR, 'SLICE_02_ERROR.png');
    await page.screenshot({ path: errScreenshot, fullPage: true }).catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

run();


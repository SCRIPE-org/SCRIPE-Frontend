const fs = require('fs');
const path = require('path');

const LEDGER_CSV_PATH = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/SCENARIO_EXECUTION_LEDGER.csv');
const INVENTORY_CSV_PATH = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/owner-browser-deep-audit/ROUTE_ACTION_COVERAGE_INVENTORY.csv');
const BASELINE_MATRIX_PATH = path.resolve(__dirname, '../../../docs/hrms/full-system-uat/HRMS_COMPREHENSIVE_SCENARIO_MATRIX.csv');

// In-memory ledger map: ScenarioId -> Row Object
const ledger = new Map();

function initLedger() {
  if (fs.existsSync(LEDGER_CSV_PATH)) {
    const lines = fs.readFileSync(LEDGER_CSV_PATH, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);
    const header = parseCsvLine(lines[0]);
    for (let i = 1; i < lines.length; i++) {
      const row = parseCsvLine(lines[i]);
      if (!row || row.length < 5) continue;
      const id = row[0];
      ledger.set(id, {
        ScenarioId: id,
        Phase: row[1] || '01',
        RoutePage: row[2] || '/hrms',
        Action: row[3] || '',
        Persona: row[4] || 'HR Admin',
        TenantBranch: row[5] || 'Al Ahly SC',
        Fixture: row[6] || 'Synthetic UAT',
        Preconditions: row[7] || '',
        Input: row[8] || '',
        ExpectedUI: row[9] || '',
        ExpectedAPI: row[10] || '',
        ExpectedPersistence: row[11] || '',
        BrowserEnv: row[12] || 'Chrome Visible',
        Actual: row[13] || '',
        Status: row[14] || 'NOT_RUN',
        Severity: row[15] || 'P2',
        EvidencePaths: row[16] || '',
        DefectId: row[17] || ''
      });
    }
    return;
  }

  if (fs.existsSync(BASELINE_MATRIX_PATH)) {
    const lines = fs.readFileSync(BASELINE_MATRIX_PATH, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0);
    // Header: ID,Phase,Category,Method,Priority,Scenario,Expected,Status,Evidence,IssueID,Notes
    const header = lines[0].split(',');
    for (let i = 1; i < lines.length; i++) {
      // Parse CSV line taking quotes into account
      const row = parseCsvLine(lines[i]);
      if (!row || row.length < 5) continue;
      const id = row[0];
      ledger.set(id, {
        ScenarioId: id,
        Phase: row[1] || '01',
        RoutePage: mapCategoryToRoute(row[2]),
        Action: row[5] || '',
        Persona: 'HR Admin (ahly.admin@scripe-dev.local)',
        TenantBranch: 'Al Ahly SC / Gezira Main Campus',
        Fixture: 'Synthetic UAT Fixtures',
        Preconditions: 'Active authenticated session with HRMS permissions',
        Input: 'Standard valid inputs or test edge cases',
        ExpectedUI: row[6] || '',
        ExpectedAPI: '200 OK / Structured RFC 7231 ProblemDetails on rejection',
        ExpectedPersistence: 'PostgreSQL hrms schema verified',
        BrowserEnv: 'Chrome Visible / Desktop 1440x900 / Dark Theme / en-US',
        Actual: 'Not yet executed',
        Status: 'NOT_RUN',
        Severity: row[4] || 'P2',
        EvidencePaths: '',
        DefectId: ''
      });
    }
  }

  // Add newly required Full Legal Name and regression-specific scenarios
  const newScenarios = [
    {
      id: 'NAME-01',
      phase: '01',
      route: '/hrms/employees',
      action: 'Quick Add Employee with 4-part Arabic Full Legal Name',
      expected: 'Full Legal Name persisted as single canonical string without artificial split',
      sev: 'P1'
    },
    {
      id: 'NAME-02',
      phase: '01',
      route: '/hrms/employees/[id]',
      action: 'Edit Profile Full Legal Name and Save',
      expected: 'Profile header immediately shows updated legal name',
      sev: 'P1'
    },
    {
      id: 'NAME-03',
      phase: '01',
      route: '/hrms/employees',
      action: 'Navigate Back to Directory after Edit WITHOUT manual refresh',
      expected: 'Directory table displays newly updated Full Legal Name immediately (Owner Slice 2 check)',
      sev: 'P1'
    },
    {
      id: 'NAME-04',
      phase: '01',
      route: '/hrms/employees',
      action: 'Search Directory by newly updated Full Legal Name immediately',
      expected: 'Row matches new name and does not match obsolete old name',
      sev: 'P1'
    },
    {
      id: 'NAME-05',
      phase: '01',
      route: '/hrms/employees/[id]',
      action: 'Edit Full Legal Name twice consecutively and navigate back',
      expected: 'Cache invalidates smoothly; second name update appears immediately without refresh',
      sev: 'P1'
    },
    {
      id: 'NAME-06',
      phase: '01',
      route: '/hrms/employees',
      action: 'Verify browser Back/Forward navigation preserves fresh directory state',
      expected: 'Directory cache stays accurate without stale data resurrection',
      sev: 'P1'
    },
    {
      id: 'UIX-01',
      phase: 'Cross-cutting',
      route: '/hrms',
      action: 'Responsive Viewport Test at Desktop 1440px',
      expected: 'Nexus Token System compliant; matte slab cards, zero resting shadows, proper ink tokens',
      sev: 'P2'
    },
    {
      id: 'UIX-02',
      phase: 'Cross-cutting',
      route: '/hrms/employees',
      action: 'Responsive Viewport Test at Tablet 768px',
      expected: 'Table and action bars adjust without layout break or clipped controls',
      sev: 'P2'
    },
    {
      id: 'UIX-03',
      phase: 'Cross-cutting',
      route: '/hrms/employees/[id]',
      action: 'Responsive Viewport Test at Mobile 390px',
      expected: 'Profile tabs scroll horizontally; form dialogs adapt without cutoff',
      sev: 'P2'
    },
    {
      id: 'UIX-04',
      phase: 'Cross-cutting',
      route: '/hrms',
      action: 'Theme Parity: Light Theme vs Dark Theme',
      expected: 'Full semantic token parity; no unreadable white-on-white or dark-on-dark text',
      sev: 'P2'
    },
    {
      id: 'UIX-05',
      phase: 'Cross-cutting',
      route: '/hrms',
      action: 'Localization & Layout: Arabic RTL Locale',
      expected: 'Right-to-left layout; translated strings rendered without raw keys or arrow direction reversal',
      sev: 'P2'
    }
  ];

  for (const s of newScenarios) {
    if (!ledger.has(s.id)) {
      ledger.set(s.id, {
        ScenarioId: s.id,
        Phase: s.phase,
        RoutePage: s.route,
        Action: s.action,
        Persona: 'HR Admin (ahly.admin@scripe-dev.local)',
        TenantBranch: 'Al Ahly SC / Gezira Main Campus',
        Fixture: 'Synthetic UAT Fixtures',
        Preconditions: 'Active authenticated session',
        Input: 'Arabic/English test strings',
        ExpectedUI: s.expected,
        ExpectedAPI: '200 OK',
        ExpectedPersistence: 'hrms database tables verified',
        BrowserEnv: 'Chrome Visible / Desktop 1440x900 / Dark Theme / en-US',
        Actual: 'Not yet executed',
        Status: 'NOT_RUN',
        Severity: s.sev,
        EvidencePaths: '',
        DefectId: ''
      });
    }
  }
}

function mapCategoryToRoute(cat) {
  if (!cat) return '/hrms';
  switch (cat.toUpperCase()) {
    case 'ENV': return '/hrms';
    case 'LEG': return '/hrms/staff-members';
    case 'EMP': return '/hrms/employees';
    case 'ORG': return '/hrms/employees/[id]';
    case 'JOB': return '/hrms/jobs';
    case 'CON': return '/hrms/employees/[id]#contracts';
    case 'PER': return '/hrms/employees/[id]#personal';
    case 'DOC': return '/hrms/employees/[id]#documents';
    case 'SCH': return '/hrms/attendance#schedules';
    case 'ATT': return '/hrms/attendance';
    case 'LEV': return '/hrms/leaves';
    case 'CMP': return '/hrms/employees/[id]#compensation';
    case 'PAY': return '/hrms/payroll';
    case 'SEC': return '/api/v1/hrms/*';
    case 'UIX': return '/hrms';
    default: return '/hrms';
  }
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function updateScenarioResult(id, updates) {
  if (!ledger.has(id)) {
    console.warn(`[LEDGER] Scenario ${id} not found in ledger, registering new...`);
    ledger.set(id, {
      ScenarioId: id,
      Phase: updates.Phase || '01',
      RoutePage: updates.RoutePage || '/hrms',
      Action: updates.Action || id,
      Persona: 'HR Admin',
      TenantBranch: 'Al Ahly SC',
      Fixture: 'Synthetic UAT',
      Preconditions: '',
      Input: '',
      ExpectedUI: '',
      ExpectedAPI: '',
      ExpectedPersistence: '',
      BrowserEnv: 'Chrome Visible',
      Actual: '',
      Status: 'NOT_RUN',
      Severity: 'P2',
      EvidencePaths: '',
      DefectId: ''
    });
  }
  const item = ledger.get(id);
  Object.assign(item, updates);
}

function saveLedger() {
  const headers = [
    'ScenarioId', 'Phase', 'Route/Page', 'Action', 'Persona',
    'Tenant/Branch', 'Fixture', 'Preconditions', 'Input',
    'ExpectedUI', 'ExpectedAPI', 'ExpectedPersistence',
    'Browser/Desktop/Theme/Locale', 'Actual', 'Status',
    'Severity', 'EvidencePaths', 'DefectId'
  ];

  const escapeCsv = (val) => {
    if (val === undefined || val === null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [headers.join(',')];
  for (const item of ledger.values()) {
    rows.push([
      escapeCsv(item.ScenarioId),
      escapeCsv(item.Phase),
      escapeCsv(item.RoutePage),
      escapeCsv(item.Action),
      escapeCsv(item.Persona),
      escapeCsv(item.TenantBranch),
      escapeCsv(item.Fixture),
      escapeCsv(item.Preconditions),
      escapeCsv(item.Input),
      escapeCsv(item.ExpectedUI),
      escapeCsv(item.ExpectedAPI),
      escapeCsv(item.ExpectedPersistence),
      escapeCsv(item.BrowserEnv),
      escapeCsv(item.Actual),
      escapeCsv(item.Status),
      escapeCsv(item.Severity),
      escapeCsv(item.EvidencePaths),
      escapeCsv(item.DefectId)
    ].join(','));
  }

  fs.writeFileSync(LEDGER_CSV_PATH, rows.join('\n'), 'utf8');
  console.log(`[LEDGER] Saved ${ledger.size} scenarios to ${LEDGER_CSV_PATH}`);

  // Also write the route action coverage inventory
  const invHeaders = ['ScenarioId', 'Phase', 'Route', 'Action', 'TargetElement', 'Persona', 'State', 'ExpectedOutcome'];
  const invRows = [invHeaders.join(',')];
  for (const item of ledger.values()) {
    invRows.push([
      escapeCsv(item.ScenarioId),
      escapeCsv(item.Phase),
      escapeCsv(item.RoutePage),
      escapeCsv(item.Action),
      escapeCsv(item.Action.split(' ')[0]),
      escapeCsv(item.Persona),
      escapeCsv(item.Status === 'PASS' ? 'Verified' : 'Pending'),
      escapeCsv(item.ExpectedUI)
    ].join(','));
  }
  fs.writeFileSync(INVENTORY_CSV_PATH, invRows.join('\n'), 'utf8');
  console.log(`[INVENTORY] Saved ${ledger.size} items to ${INVENTORY_CSV_PATH}`);
}

function getSummary() {
  const counts = { TOTAL: ledger.size, PASS: 0, FAIL: 0, BLOCKED: 0, NOT_RUN: 0, NOT_APPLICABLE: 0 };
  for (const item of ledger.values()) {
    if (counts[item.Status] !== undefined) counts[item.Status]++;
    else counts.NOT_RUN++;
  }
  return counts;
}

// Auto-initialize on import
initLedger();

module.exports = {
  ledger,
  updateScenarioResult,
  saveLedger,
  getSummary
};

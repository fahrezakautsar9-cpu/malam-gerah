import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DASHBOARD_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(DASHBOARD_ROOT, '..');
const V2_DASHBOARD_DATA = path.join(REPO_ROOT, 'v2', 'dashboard_data');
const V2_RESULTS = path.join(REPO_ROOT, 'v2', 'results');
const OUTPUT_DIR = path.join(DASHBOARD_ROOT, 'public', 'data');

/**
 * RFC 4180-compliant CSV parser returning an array of header-keyed objects.
 */
function parseCsvRows(rawText, stringColumns = new Set()) {
  const text = rawText.replace(/^\uFEFF/, '');
  const records = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    records.push(row);
  }

  if (records.length === 0) {
    return [];
  }

  const headers = records[0];
  const parsed = [];

  for (let r = 1; r < records.length; r += 1) {
    const values = records[r];
    if (values.length === 1 && values[0] === '') {
      continue;
    }
    if (values.length !== headers.length) {
      throw new Error(
        `CSV column count mismatch on row ${r + 1}: expected ${headers.length}, got ${values.length}`,
      );
    }

    const obj = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c];
      const rawVal = values[c];
      obj[key] = parseCsvCell(rawVal, key, stringColumns);
    }
    parsed.push(obj);
  }

  return parsed;
}

const NUMERIC_RE = /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/;

function parseCsvCell(rawVal, columnName, stringColumns) {
  if (rawVal === '') {
    return null;
  }
  if (rawVal === 'True') {
    return true;
  }
  if (rawVal === 'False') {
    return false;
  }
  if (stringColumns.has(columnName)) {
    return rawVal;
  }
  if (NUMERIC_RE.test(rawVal)) {
    const num = Number(rawVal);
    if (!Number.isFinite(num)) {
      throw new Error(`Non-finite numeric value "${rawVal}" in column "${columnName}"`);
    }
    return num;
  }
  return rawVal;
}

function verifyManifest(manifest) {
  const entries = Object.entries(manifest.files ?? {});
  if (entries.length !== 11) {
    throw new Error(`Expected 11 manifest files, found ${entries.length}`);
  }

  for (const [relPath, expected] of entries) {
    const absPath = path.join(V2_DASHBOARD_DATA, relPath);
    const buffer = readFileSync(absPath);
    const actualBytes = buffer.length;
    const actualSha256 = createHash('sha256').update(buffer).digest('hex');

    if (actualBytes !== expected.bytes) {
      throw new Error(
        `Byte length mismatch for "${relPath}": expected ${expected.bytes}, got ${actualBytes}`,
      );
    }
    if (actualSha256 !== expected.sha256) {
      throw new Error(
        `SHA-256 mismatch for "${relPath}": expected ${expected.sha256}, got ${actualSha256}`,
      );
    }
  }

  return entries.length;
}

function slotTimestampMs(slotStr) {
  const iso = slotStr.includes('T') ? slotStr : slotStr.replace(' ', 'T');
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid hourly slot timestamp: "${slotStr}"`);
  }
  return ms;
}

function groupHourlyByNight(hourlyRows) {
  const grouped = {};
  for (const row of hourlyRows) {
    const night = row.night;
    if (!night) {
      throw new Error('Hourly row is missing "night" key');
    }
    if (!grouped[night]) {
      grouped[night] = [];
    }
    grouped[night].push(row);
  }

  for (const night of Object.keys(grouped)) {
    grouped[night].sort((a, b) => slotTimestampMs(a.slot) - slotTimestampMs(b.slot));
  }

  return grouped;
}

const NIGHT_STRING_COLS = new Set(['date', 'night_id', 'time_16']);
const HOURLY_STRING_COLS = new Set(['night', 'slot', 'time', 't_type']);
const DEV_STRING_COLS = new Set(['model']);
const ALLOC_STRING_COLS = new Set(['source']);
const RIDGE_STRING_COLS = new Set(['feature']);
const SOURCE_AUDIT_STRING_COLS = new Set([
  'temperature_Source_Code',
  'temperature_Quality_Code',
  'temperature_Report_Type',
  'temperature_Source_Station_ID',
]);
const CHANGED_CHOICES_STRING_COLS = new Set(['date']);

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function readCsv(filePath, stringCols) {
  return parseCsvRows(readFileSync(filePath, 'utf8'), stringCols);
}

function buildScopePayload(scope, baseDir) {
  const summary = readJson(path.join(baseDir, 'summary.json'));
  const coverage = readCsv(path.join(baseDir, 'coverage.csv'));
  const nights = readCsv(path.join(baseDir, 'nights.csv'), NIGHT_STRING_COLS);
  const hourly = readCsv(path.join(baseDir, 'hourly.csv'), HOURLY_STRING_COLS);

  if (nights.length !== 334) {
    throw new Error(`Expected 334 nights in scope "${scope}", found ${nights.length}`);
  }
  if (nights[0].date !== '2026-01-01' || nights[nights.length - 1].date !== '2026-11-30') {
    throw new Error(`Unexpected calendar bounds in scope "${scope}"`);
  }

  return {
    scope,
    summary,
    coverage,
    nights,
    hourlyByDate: groupHourlyByNight(hourly),
  };
}

function main() {
  const manifestPath = path.join(V2_DASHBOARD_DATA, 'manifest.json');
  const manifest = readJson(manifestPath);
  const manifestVerifiedFiles = verifyManifest(manifest);

  const strictPayload = buildScopePayload('strict', V2_DASHBOARD_DATA);
  const sensitivityPayload = buildScopePayload(
    'sensitivity',
    path.join(V2_DASHBOARD_DATA, 'sensitivity_413'),
  );

  const metaPayload = {
    manifest,
    manifestVerifiedFiles,
    development: readCsv(path.join(V2_DASHBOARD_DATA, 'development.csv'), DEV_STRING_COLS),
    allocation: readCsv(path.join(V2_DASHBOARD_DATA, 'allocation.csv'), ALLOC_STRING_COLS),
    ridgeCoefficients: readCsv(path.join(V2_RESULTS, 'ridge_coefficients.csv'), RIDGE_STRING_COLS),
    sourceAudit: readCsv(path.join(V2_RESULTS, 'source_audit.csv'), SOURCE_AUDIT_STRING_COLS),
    changedChoices413: readCsv(
      path.join(V2_RESULTS, 'changed_choices_413.csv'),
      CHANGED_CHOICES_STRING_COLS,
    ),
    aprilNovember: readJson(path.join(V2_RESULTS, 'april_november.json')),
    verification: readJson(path.join(V2_RESULTS, 'verification.json')),
  };

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(path.join(OUTPUT_DIR, 'strict.json'), JSON.stringify(strictPayload), 'utf8');
  writeFileSync(
    path.join(OUTPUT_DIR, 'sensitivity.json'),
    JSON.stringify(sensitivityPayload),
    'utf8',
  );
  writeFileSync(path.join(OUTPUT_DIR, 'meta.json'), JSON.stringify(metaPayload), 'utf8');

  console.log(
    `[sync-research-data] Verified ${manifestVerifiedFiles} manifest files (SHA-256 + byte length). Emitted strict.json, sensitivity.json, meta.json.`,
  );
}

try {
  main();
} catch (error) {
  console.error('[sync-research-data] FAILED:', error instanceof Error ? error.message : error);
  process.exit(1);
}

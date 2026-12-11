import * as XLSX from 'xlsx';
import { EmployeeRecord, REQUIRED_COLUMNS, UploadParseResult } from '../types/hr';

const NUMERIC_COLUMNS = new Set<string>([
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Commute_Minutes',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
]);

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .replace(/\s+/g, '_')
    .toLowerCase();
}

function parseOptionalNumber(
  raw: unknown,
  colName: string,
  rowIndex: number,
  invalidCells: Array<{ row: number; col: string; value: string }>
): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const str = String(raw).trim();
  if (
    str === '' ||
    str.toLowerCase() === 'na' ||
    str.toLowerCase() === 'n/a' ||
    str.toLowerCase() === 'null' ||
    str === '-'
  ) {
    return null;
  }
  const cleaned = str.replace(/,/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    invalidCells.push({ row: rowIndex, col: colName, value: str });
    return null;
  }
  return parsed;
}

function normalizeYesNo(raw: unknown): 'Yes' | 'No' | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
  const s = String(raw).trim().toLowerCase();
  if (['yes', 'y', '1', 'true', 'left', 'attrited'].includes(s)) return 'Yes';
  if (['no', 'n', '0', 'false', 'active', 'retained'].includes(s)) return 'No';
  return null;
}

function formatCellString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}T00:00:00/.test(str)) {
    return str.slice(0, 10);
  }
  return str;
}

function formatExitDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
    return String(raw);
  }
  const str = formatCellString(raw);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const mdy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (mdy) {
    const m = mdy[1].padStart(2, '0');
    const d = mdy[2].padStart(2, '0');
    const y = mdy[3].length === 2 ? `20${mdy[3]}` : mdy[3];
    return `${y}-${m}-${d}`;
  }
  return str;
}

export function parseEmployeeBuffer(
  buffer: ArrayBuffer,
  fileName: string
): UploadParseResult {
  try {
    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: false,
      raw: true,
    });

    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        success: false,
        records: [],
        errors: ['The uploaded workbook does not contain any readable sheets.'],
        warnings: [],
        fileName,
      };
    }

    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (!matrix || matrix.length < 2) {
      return {
        success: false,
        records: [],
        errors: [
          'The uploaded file has no employee rows. Ensure Row 1 contains the 21 column headers and Row 2+ contains employee records.',
        ],
        warnings: [],
        fileName,
      };
    }

    const rawHeaders = (matrix[0] || []).map((h) => String(h ?? '').trim());
    const headerIndexMap = new Map<string, number>();
    rawHeaders.forEach((h, idx) => {
      if (h) headerIndexMap.set(normalizeHeader(h), idx);
    });

    const missingColumns: string[] = [];
    const colPositions: Record<string, number> = {};

    for (const reqCol of REQUIRED_COLUMNS) {
      const idx = headerIndexMap.get(normalizeHeader(reqCol));
      if (idx === undefined) {
        missingColumns.push(reqCol);
      } else {
        colPositions[reqCol] = idx;
      }
    }

    if (missingColumns.length > 0) {
      return {
        success: false,
        records: [],
        errors: [
          `Missing required column(s): ${missingColumns.join(', ')}. Expected all 21 standard schema columns.`,
        ],
        warnings: [],
        fileName,
      };
    }

    const records: EmployeeRecord[] = [];
    const invalidNumericCells: Array<{ row: number; col: string; value: string }> = [];
    let invalidAttritionRows = 0;
    let missingAttritionDefaulted = 0;

    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      if (!row || row.every((cell) => String(cell ?? '').trim() === '')) {
        continue;
      }

      const getVal = (col: string) => row[colPositions[col]];
      const employeeId = formatCellString(getVal('Employee_ID')) || `ROW-${r + 1}`;
      const rawAttrition = getVal('Attrition');
      let attrition = normalizeYesNo(rawAttrition);

      if (!attrition) {
        if (String(rawAttrition ?? '').trim() === '') {
          attrition = 'No';
          missingAttritionDefaulted++;
        } else {
          invalidAttritionRows++;
          continue;
        }
      }

      const rawOvertime = normalizeYesNo(getVal('Overtime'));
      const overtime: 'Yes' | 'No' | 'Unknown' = rawOvertime ?? 'Unknown';

      const record: EmployeeRecord = {
        Employee_ID: employeeId,
        Department: formatCellString(getVal('Department')) || 'Unspecified',
        Job_Level: formatCellString(getVal('Job_Level')) || 'Unspecified',
        Location: formatCellString(getVal('Location')) || 'Unspecified',
        Gender: formatCellString(getVal('Gender')) || 'Unspecified',
        Age: parseOptionalNumber(getVal('Age'), 'Age', r + 1, invalidNumericCells),
        Tenure_Years: parseOptionalNumber(
          getVal('Tenure_Years'),
          'Tenure_Years',
          r + 1,
          invalidNumericCells
        ),
        Annual_CTC_Lakh: parseOptionalNumber(
          getVal('Annual_CTC_Lakh'),
          'Annual_CTC_Lakh',
          r + 1,
          invalidNumericCells
        ),
        Work_Mode: formatCellString(getVal('Work_Mode')) || 'Unspecified',
        Commute_Minutes: parseOptionalNumber(
          getVal('Commute_Minutes'),
          'Commute_Minutes',
          r + 1,
          invalidNumericCells
        ),
        Overtime: overtime,
        Job_Satisfaction: parseOptionalNumber(
          getVal('Job_Satisfaction'),
          'Job_Satisfaction',
          r + 1,
          invalidNumericCells
        ),
        Work_Life_Balance: parseOptionalNumber(
          getVal('Work_Life_Balance'),
          'Work_Life_Balance',
          r + 1,
          invalidNumericCells
        ),
        Manager_Rating: parseOptionalNumber(
          getVal('Manager_Rating'),
          'Manager_Rating',
          r + 1,
          invalidNumericCells
        ),
        Performance_Rating: parseOptionalNumber(
          getVal('Performance_Rating'),
          'Performance_Rating',
          r + 1,
          invalidNumericCells
        ),
        Years_Since_Promotion: parseOptionalNumber(
          getVal('Years_Since_Promotion'),
          'Years_Since_Promotion',
          r + 1,
          invalidNumericCells
        ),
        Training_Hours: parseOptionalNumber(
          getVal('Training_Hours'),
          'Training_Hours',
          r + 1,
          invalidNumericCells
        ),
        Attrition: attrition,
        Exit_Date: formatExitDate(getVal('Exit_Date')),
        Exit_Type: formatCellString(getVal('Exit_Type')),
        Exit_Reason: formatCellString(getVal('Exit_Reason')),
      };

      records.push(record);
    }

    if (records.length === 0) {
      return {
        success: false,
        records: [],
        errors: [
          'No valid employee records could be parsed. Verify that the Attrition column uses Yes/No values and numeric columns contain numbers.',
        ],
        warnings: [],
        fileName,
      };
    }

    const totalNumericCells = records.length * NUMERIC_COLUMNS.size;
    if (invalidNumericCells.length > Math.max(15, totalNumericCells * 0.2)) {
      const sample = invalidNumericCells
        .slice(0, 3)
        .map((c) => `Row ${c.row} (${c.col}: "${c.value}")`)
        .join('; ');
      return {
        success: false,
        records: [],
        errors: [
          `Data type validation failed: ${invalidNumericCells.length} non-numeric entries found in numeric columns (e.g., ${sample}).`,
        ],
        warnings: [],
        fileName,
      };
    }

    const warnings: string[] = [];
    if (invalidNumericCells.length > 0) {
      warnings.push(
        `${invalidNumericCells.length} numeric cell(s) contained invalid values and were treated as missing data.`
      );
    }
    if (invalidAttritionRows > 0) {
      warnings.push(
        `${invalidAttritionRows} row(s) had unrecognized Attrition values (expected Yes/No) and were excluded.`
      );
    }
    if (missingAttritionDefaulted > 0) {
      warnings.push(
        `${missingAttritionDefaulted} row(s) had blank Attrition values and were treated as No.`
      );
    }

    return {
      success: true,
      records,
      errors: [],
      warnings,
      fileName,
    };
  } catch (err) {
    return {
      success: false,
      records: [],
      errors: [
        `Could not read "${fileName}". ${err instanceof Error ? err.message : 'Ensure the file is a valid CSV or Excel workbook.'}`,
      ],
      warnings: [],
      fileName,
    };
  }
}

export async function parseEmployeeFile(file: File): Promise<UploadParseResult> {
  const fileName = file.name;
  const lower = fileName.toLowerCase();

  if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
    return {
      success: false,
      records: [],
      errors: [
        `Unsupported file format ("${fileName}"). Please upload a .csv, .xlsx, or .xls file.`,
      ],
      warnings: [],
      fileName,
    };
  }

  const buffer = await file.arrayBuffer();
  return parseEmployeeBuffer(buffer, fileName);
}

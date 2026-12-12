import { DateTimePickMode, Label, LabelColor, LabelWithColor, TimerRecord } from '../model';

export interface ParsedLogsCsv {
  labels: Label[];
  records: TimerRecord[];
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current);
  return cells;
}

export function exportLogsToCsv(
  labels: LabelWithColor[],
  colors: LabelColor[],
  records: TimerRecord[]
): string {
  const lines: string[] = [];

  lines.push('SECTION,id,parentId,name,colorId,orderIndex,isUncertainOnly,isArchived');
  for (const item of labels) {
    const l = item.label;
    lines.push(
      [
        'LABEL',
        escapeCsvCell(l.id ?? ''),
        escapeCsvCell(l.parentId ?? ''),
        escapeCsvCell(l.name),
        escapeCsvCell(l.colorId),
        escapeCsvCell(l.orderIndex),
        escapeCsvCell(l.isUncertainOnly),
        escapeCsvCell(l.isArchived),
      ].join(',')
    );
  }

  lines.push('SECTION,id,colorArgb,orderIndex');
  for (const c of colors) {
    lines.push(
      [
        'COLOR',
        escapeCsvCell(c.id ?? ''),
        escapeCsvCell(c.colorArgb),
        escapeCsvCell(c.orderIndex),
      ].join(',')
    );
  }

  lines.push('SECTION,id,value,startTimestamp,labelId,dateTimeMode');
  for (const r of records) {
    lines.push(
      [
        'RECORD',
        escapeCsvCell(r.id ?? ''),
        escapeCsvCell(r.value),
        escapeCsvCell(r.startTimestamp),
        escapeCsvCell(r.labelId ?? ''),
        escapeCsvCell(r.dateTimeMode),
      ].join(',')
    );
  }

  return lines.join('\n');
}

const VALID_MODES: DateTimePickMode[] = ['DATE_AND_TIME', 'DATE_ONLY', 'TIME_ONLY'];

export function parseLogsFromCsv(csvText: string): ParsedLogsCsv {
  const labels: Label[] = [];
  const records: TimerRecord[] = [];

  const rawLines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  for (const line of rawLines) {
    const cols = parseCsvLine(line);
    const kind = cols[0]?.trim();
    if (!kind || kind === 'SECTION') continue;

    if (kind === 'LABEL') {
      const name = cols[3]?.trim() ?? '';
      if (!name) continue;
      const parsedId = cols[1] ? Number(cols[1]) : undefined;
      const parentId = cols[2] && !Number.isNaN(Number(cols[2])) ? Number(cols[2]) : null;
      const colorId = cols[4] && !Number.isNaN(Number(cols[4])) ? Number(cols[4]) : 1;
      const orderIndex = cols[5] && !Number.isNaN(Number(cols[5])) ? Number(cols[5]) : 0;
      const isUncertainOnly = cols[6]?.toLowerCase() === 'true';
      const isArchived = cols[7]?.toLowerCase() === 'true';

      labels.push({
        ...(parsedId !== undefined && !Number.isNaN(parsedId) ? { id: parsedId } : {}),
        parentId,
        name,
        colorId,
        orderIndex,
        isUncertainOnly,
        isArchived,
      });
    } else if (kind === 'RECORD') {
      const parsedId = cols[1] ? Number(cols[1]) : undefined;
      const value = cols[2] && !Number.isNaN(Number(cols[2])) ? Number(cols[2]) : 0;
      const startTimestamp =
        cols[3] && !Number.isNaN(Number(cols[3])) ? Number(cols[3]) : Date.now();
      const labelId = cols[4] && !Number.isNaN(Number(cols[4])) ? Number(cols[4]) : null;
      const modeCandidate = cols[5]?.trim() as DateTimePickMode | undefined;
      const dateTimeMode =
        modeCandidate && VALID_MODES.includes(modeCandidate) ? modeCandidate : 'DATE_AND_TIME';

      records.push({
        ...(parsedId !== undefined && !Number.isNaN(parsedId) ? { id: parsedId } : {}),
        value,
        startTimestamp,
        labelId,
        dateTimeMode,
      });
    }
  }

  return { labels, records };
}

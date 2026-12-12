import { LabelWithColor, TimerRecordWithLabel } from '../model';
import {
  ActivityDataIndex,
  DayActivityBucket,
  IndexedRecord,
  StatEntry,
  TimeSpan,
} from './activity.models';

const MS_PER_DAY = 86_400_000;

// ---------- Local epoch-day helpers (equivalent of java.time.LocalDate.toEpochDay) ----------

export function toEpochDay(date: Date): number {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY);
}

export function epochDayToDate(day: number): Date {
  const utc = new Date(day * MS_PER_DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

export function mondayEpochDay(epochDay: number): number {
  const dow = (epochDayToDate(epochDay).getDay() + 6) % 7; // Monday = 0
  return epochDay - dow;
}

// ---------- Index (port of buildActivityIndex) ----------

export function buildActivityIndex(
  records: TimerRecordWithLabel[],
  labels: LabelWithColor[],
): ActivityDataIndex {
  const labelsById = new Map<number, LabelWithColor>();
  for (const item of labels) {
    if (item.label.id !== undefined) labelsById.set(item.label.id, item);
  }

  const byDay = new Map<number, DayActivityBucket>();
  const allRecords: IndexedRecord[] = [];

  for (const { record, label } of records) {
    const d = new Date(record.startTimestamp);
    const startHourFloat = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    const resolvedLabel =
      label ?? (record.labelId !== null ? (labelsById.get(record.labelId) ?? null) : null);

    const indexed: IndexedRecord = {
      id: record.id,
      startTimestampMillis: record.startTimestamp,
      startHourFloat,
      durationSeconds: record.value,
      labelId: record.labelId,
      label: resolvedLabel,
      dateTimeMode: record.dateTimeMode,
    };
    allRecords.push(indexed);

    const isPinnedToDay =
      record.startTimestamp > 0 &&
      (record.dateTimeMode === 'DATE_AND_TIME' || record.dateTimeMode === 'DATE_ONLY');

    if (isPinnedToDay) {
      const epochDay = toEpochDay(d);
      let bucket = byDay.get(epochDay);
      if (!bucket) {
        bucket = { epochDay, totalSeconds: 0, recordCount: 0, records: [] };
        byDay.set(epochDay, bucket);
      }
      bucket.records.push(indexed);
      bucket.totalSeconds += indexed.durationSeconds;
      bucket.recordCount += 1;
    }
  }

  return { byDay, labelsById, allRecords };
}

// ---------- Donut stats (port of computeStatsFromIndex + the filtering in DonutWidget) ----------

function computeStatsFromIndex(
  index: ActivityDataIndex,
  span: TimeSpan,
  offset: number,
  customStartDay: number | null,
  customEndDay: number | null,
): Map<number | null, StatEntry> {
  const result = new Map<number | null, StatEntry>();

  const add = (rec: IndexedRecord): void => {
    const label =
      rec.label ?? (rec.labelId !== null ? (index.labelsById.get(rec.labelId) ?? null) : null);
    const key = label?.label.id ?? null;
    const current = result.get(key);
    if (current) current.seconds += rec.durationSeconds;
    else result.set(key, { label, seconds: rec.durationSeconds });
  };

  const addDays = (from: number, count: number): void => {
    for (let i = 0; i < count; i++) index.byDay.get(from + i)?.records.forEach(add);
  };

  const today = toEpochDay(new Date());

  switch (span) {
    case 'DAY':
      addDays(today + offset, 1);
      break;
    case 'WEEK':
      addDays(mondayEpochDay(today) + offset * 7, 7);
      break;
    case 'MONTH': {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      addDays(toEpochDay(first), days);
      break;
    }
    case 'YEAR': {
      const year = new Date().getFullYear() + offset;
      const start = toEpochDay(new Date(year, 0, 1));
      const end = toEpochDay(new Date(year + 1, 0, 1));
      addDays(start, end - start);
      break;
    }
    case 'ALL_TIME':
      index.allRecords.forEach(add);
      break;
    case 'CUSTOM':
      if (customStartDay !== null) {
        const end = customEndDay ?? customStartDay;
        addDays(customStartDay, end - customStartDay + 1);
      }
      break;
  }

  return result;
}

export function buildDonutStats(
  index: ActivityDataIndex,
  labels: LabelWithColor[],
  span: TimeSpan,
  offset: number,
  customStartDay: number | null,
  customEndDay: number | null,
  selectedIds: Set<number> | null,
  groupSubLabels: boolean,
): StatEntry[] {
  const raw = computeStatsFromIndex(index, span, offset, customStartDay, customEndDay);
  const includeAll = selectedIds === null || selectedIds.size >= labels.length;

  const labelsById = new Map<number, LabelWithColor>();
  if (groupSubLabels) {
    for (const l of labels) if (l.label.id !== undefined) labelsById.set(l.label.id, l);
    for (const e of raw.values()) {
      if (e.label?.label.id !== undefined) labelsById.set(e.label.label.id, e.label);
    }
  }

  const out = new Map<number | null, StatEntry>();
  for (const { label, seconds } of raw.values()) {
    const id = label?.label.id ?? null;
    if (label && !includeAll && id !== null && !selectedIds!.has(id)) continue;

    const parentId = label?.label.parentId ?? null;
    const target =
      groupSubLabels && parentId !== null ? (labelsById.get(parentId) ?? label) : label;

    const key = target?.label.id ?? null;
    const current = out.get(key);
    if (current) current.seconds += seconds;
    else out.set(key, { label: target, seconds });
  }

  return [...out.values()];
}

// ---------- Titles & strings ----------

export function timeSpanName(span: TimeSpan): string {
  switch (span) {
    case 'DAY':
      return 'Today';
    case 'WEEK':
      return 'Week';
    case 'MONTH':
      return 'Month';
    case 'YEAR':
      return 'Year';
    case 'ALL_TIME':
      return 'All time';
    case 'CUSTOM':
      return 'Custom range';
  }
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

function formatCustomDay(epochDay: number): string {
  const d = epochDayToDate(epochDay);
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(-2)}`;
}

export function getRangeTitle(
  span: TimeSpan,
  offset: number,
  customStartDay: number | null,
  customEndDay: number | null,
): string {
  const today = toEpochDay(new Date());

  switch (span) {
    case 'DAY': {
      if (offset === 0) return 'Today';
      if (offset === -1) return 'Yesterday';
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }).format(epochDayToDate(today + offset));
    }
    case 'WEEK': {
      const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: '2-digit' });
      const start = mondayEpochDay(today) + offset * 7;
      return `${fmt.format(epochDayToDate(start))} - ${fmt.format(epochDayToDate(start + 6))}`;
    }
    case 'MONTH': {
      const now = new Date();
      const target = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const differentYear = target.getFullYear() !== now.getFullYear();
      return new Intl.DateTimeFormat(undefined, {
        month: 'long',
        ...(differentYear ? { year: 'numeric' as const } : {}),
      }).format(target);
    }
    case 'YEAR':
      return String(new Date().getFullYear() + offset);
    case 'ALL_TIME':
      return 'All time';
    case 'CUSTOM': {
      if (customStartDay === null) return 'Custom';
      const start = formatCustomDay(customStartDay);
      if (customEndDay === null || customEndDay === customStartDay) return start;
      return `${start} - ${formatCustomDay(customEndDay)}`;
    }
  }
}

export function buildNoRecordsText(span: TimeSpan, offset: number): string {
  const relative = (unitPlural: string, now: string, next: string, last: string) => {
    if (offset === 0) return now;
    if (offset === 1) return next;
    if (offset === -1) return last;
    return offset > 0
      ? `No records in ${offset} ${unitPlural}`
      : `No records ${-offset} ${unitPlural} ago`;
  };

  switch (span) {
    case 'DAY':
      return relative('days', 'No records today', 'No records tomorrow', 'No records yesterday');
    case 'WEEK':
      return relative('weeks', 'No records this week', 'No records next week', 'No records last week');
    case 'MONTH':
      return relative('months', 'No records this month', 'No records next month', 'No records last month');
    case 'YEAR':
    case 'ALL_TIME':
      return 'No records yet';
    case 'CUSTOM':
      return 'No records in this period';
  }
}

export function formatDetailedDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (sec > 0 || parts.length === 0) parts.push(`${sec}s`);
  return parts.join(' ');
}

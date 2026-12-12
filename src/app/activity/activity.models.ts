import { DateTimePickMode, LabelWithColor } from '../model';

export type TimeSpan = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL_TIME' | 'CUSTOM';

export type WidgetType = 'DONUT' | 'CALENDAR' | 'HISTOGRAM';
export const DEFAULT_WIDGET_ORDER: WidgetType[] = ['DONUT', 'CALENDAR', 'HISTOGRAM'];

export interface IndexedRecord {
  id: number | undefined;
  startTimestampMillis: number;
  startHourFloat: number;
  durationSeconds: number;
  labelId: number | null;
  label: LabelWithColor | null;
  dateTimeMode: DateTimePickMode;
}

export interface DayActivityBucket {
  epochDay: number;
  totalSeconds: number;
  recordCount: number;
  records: IndexedRecord[];
}

export interface ActivityDataIndex {
  byDay: Map<number, DayActivityBucket>;
  labelsById: Map<number, LabelWithColor>;
  allRecords: IndexedRecord[];
}

export interface StatEntry {
  label: LabelWithColor | null;
  seconds: number;
}

export const EMPTY_ACTIVITY_INDEX: ActivityDataIndex = {
  byDay: new Map(),
  labelsById: new Map(),
  allRecords: [],
};

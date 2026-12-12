import { DateTimePickMode } from './date-time-pick-mode.model';
import { LabelWithColor } from './label.model';

export interface TimerRecord {
  id?: number;
  value: number;
  startTimestamp: number;
  labelId: number | null;
  dateTimeMode: DateTimePickMode;
}

export interface TimerRecordWithLabel {
  record: TimerRecord;
  label: LabelWithColor | null;
}


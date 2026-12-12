import { LabelWithColor } from './label.model';
import { TimerOption } from './timer-option.model';

export interface ActivePreset {
  id: number;
  labelId: number | null;
  timerOptionId: number | null;
}

export interface ActivePresetWithDetails {
  activePreset: ActivePreset;
  label: LabelWithColor | null;
  timerOption: TimerOption | null;
}

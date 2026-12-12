import { LabelWithColor, TimerOption } from '../model';
import { DEFAULT_INITIAL_TIME_SECONDS } from './timer-constants';

export type RadialAction = 'TOP' | 'RIGHT' | 'BOTTOM' | 'LEFT' | 'CENTER';

export interface HomeTimerSettings {
  isTimerButtonEnabled: boolean;
  isLabelButtonEnabled: boolean;
  isDotEnabled: boolean;
  isHintsEnabled: boolean;
  isStartIconEnabled: boolean;
  isDoubleClickEnabled: boolean;
  isSwipeBottomEnabled: boolean;
}

export const DEFAULT_HOME_TIMER_SETTINGS: HomeTimerSettings = {
  isTimerButtonEnabled: true,
  isLabelButtonEnabled: true,
  isDotEnabled: false,
  isHintsEnabled: true,
  isStartIconEnabled: true,
  isDoubleClickEnabled: true,
  isSwipeBottomEnabled: true,
};

export interface TimerSessionState {
  totalSeconds: number;
  timeLeft: number;
  isRunning: boolean;
  isCustomSession: boolean;
}

export const INITIAL_TIMER_SESSION_STATE: TimerSessionState = {
  totalSeconds: DEFAULT_INITIAL_TIME_SECONDS,
  timeLeft: DEFAULT_INITIAL_TIME_SECONDS,
  isRunning: false,
  isCustomSession: false,
};

export interface TimerWorkspaceSnapshot {
  labels: LabelWithColor[];
  timerOptions: TimerOption[];
  activeLabel: LabelWithColor | null;
  activeTimerOption: TimerOption | null;
}

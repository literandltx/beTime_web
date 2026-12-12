import { Injectable, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  DEFAULT_HOME_TIMER_SETTINGS,
  HomeTimerSettings,
  INITIAL_TIMER_SESSION_STATE,
  TimerSessionState,
} from './home-timer.models';
import { Label, TimerOption, TimerRecord } from '../model';
import {
  DEFAULT_INITIAL_TIME_SECONDS,
  MILLISECONDS_PER_MINUTE,
  SECONDS_PER_MINUTE,
  TIMER_TICK_INTERVAL_MS,
} from './timer-constants';
import { TimerStoreService } from '../model/timer-store.service';

@Injectable({
  providedIn: 'root',
})
export class TimerSessionService implements OnDestroy {
  private readonly store = inject(TimerStoreService);

  readonly labels = toSignal(this.store.labelsWithColor$(), { initialValue: [] });
  readonly timerOptions = toSignal(this.store.timerOptions$(), { initialValue: [] });
  readonly activePreset = toSignal(this.store.activePresetWithDetails$(), { initialValue: null });

  readonly session = signal<TimerSessionState>({ ...INITIAL_TIMER_SESSION_STATE });
  readonly settings = signal<HomeTimerSettings>({ ...DEFAULT_HOME_TIMER_SETTINGS });

  readonly activeLabel = computed(() => this.activePreset()?.label ?? null);
  readonly activeTimerOption = computed(() => this.activePreset()?.timerOption ?? null);
  readonly visibleLabels = computed(() => this.labels().filter((item) => !item.label.isArchived));

  readonly progressFraction = computed(() => {
    const { timeLeft, totalSeconds } = this.session();
    if (totalSeconds <= 0) return 1;
    return Math.min(1, Math.max(0, timeLeft / totalSeconds));
  });

  readonly isIdleAtPreset = computed(() => {
    const { isRunning, timeLeft, totalSeconds } = this.session();
    return !isRunning && (timeLeft === totalSeconds || timeLeft <= 0);
  });

  private tickIntervalId: ReturnType<typeof setInterval> | null = null;
  private deadlineMs: number | null = null;
  private remainingMillisOnPause: number | null = null;
  private isFinishing = false;

  constructor() {
    effect(() => {
      const presetSeconds =
        (this.activeTimerOption()?.value ?? DEFAULT_INITIAL_TIME_SECONDS / SECONDS_PER_MINUTE) *
        SECONDS_PER_MINUTE;

      const current = this.session();
      if (
        !current.isRunning &&
        !current.isCustomSession &&
        current.totalSeconds !== presetSeconds
      ) {
        this.clearRunTimers();
        this.session.set({
          totalSeconds: presetSeconds,
          timeLeft: presetSeconds,
          isRunning: false,
          isCustomSession: false,
        });
      }
    });
  }

  toggleTimer(): void {
    if (this.session().isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  }

  startTimer(): void {
    const current = this.session();
    if (current.timeLeft <= 0) return;

    const resumeMillis = this.remainingMillisOnPause ?? Math.max(0, (current.timeLeft - 1) * 1000);
    const initialSeconds = Math.max(0, Math.ceil(resumeMillis / 1000));

    this.remainingMillisOnPause = null;
    this.deadlineMs = performance.now() + resumeMillis;

    this.session.set({
      ...current,
      timeLeft: initialSeconds,
      isRunning: true,
    });

    if (resumeMillis <= 0) {
      void this.finishTimerNatural();
      return;
    }

    this.clearTickIntervalOnly();
    this.tickIntervalId = setInterval(() => {
      if (this.deadlineMs === null) return;
      const remainingMs = Math.max(0, this.deadlineMs - performance.now());
      const remainingSec = Math.ceil(remainingMs / 1000);

      if (remainingMs <= 0) {
        void this.finishTimerNatural();
        return;
      }

      if (this.session().timeLeft !== remainingSec) {
        this.session.update((s) => ({ ...s, timeLeft: remainingSec }));
      }
    }, TIMER_TICK_INTERVAL_MS);
  }

  pauseTimer(): void {
    if (this.deadlineMs === null) return;
    const remainingMs = Math.max(0, this.deadlineMs - performance.now());
    this.clearRunTimers();
    this.remainingMillisOnPause = remainingMs;

    const remainingSec = Math.ceil(remainingMs / 1000);
    if (remainingMs <= 0) {
      void this.finishTimerNatural();
      return;
    }

    this.session.update((s) => ({
      ...s,
      timeLeft: remainingSec,
      isRunning: false,
    }));
  }

  addMinute(): void {
    const current = this.session();
    const nextTotal = current.totalSeconds + SECONDS_PER_MINUTE;
    const nextTimeLeft = current.timeLeft + SECONDS_PER_MINUTE;

    if (current.isRunning && this.deadlineMs !== null) {
      this.deadlineMs += MILLISECONDS_PER_MINUTE;
    } else {
      const baseMs = this.remainingMillisOnPause ?? current.timeLeft * 1000;
      this.remainingMillisOnPause = baseMs + MILLISECONDS_PER_MINUTE;
    }

    this.session.set({
      ...current,
      totalSeconds: nextTotal,
      timeLeft: nextTimeLeft,
      isCustomSession: true,
    });
  }

  resetTimer(): void {
    this.clearRunTimers();
    const presetSeconds = this.resolvePresetSeconds();
    this.session.set({
      totalSeconds: presetSeconds,
      timeLeft: presetSeconds,
      isRunning: false,
      isCustomSession: false,
    });
  }

  async finishCurrentSession(): Promise<void> {
    if (this.isFinishing) return;
    this.isFinishing = true;

    try {
      const current = this.session();
      const remainingSeconds =
        current.isRunning && this.deadlineMs !== null
          ? Math.max(0, Math.ceil((this.deadlineMs - performance.now()) / 1000))
          : Math.max(0, current.timeLeft);

      const elapsedSeconds = Math.max(0, current.totalSeconds - remainingSeconds);

      this.resetToPresetState();

      if (elapsedSeconds > 0) {
        await this.recordSession(elapsedSeconds);
      }
    } finally {
      this.isFinishing = false;
    }
  }

  async selectLabel(label: Label): Promise<void> {
    if (label.id === undefined) return;
    await this.store.setActiveLabelId(label.id);
  }

  async selectTimerOption(option: TimerOption): Promise<void> {
    if (option.id === undefined) return;
    this.clearRunTimers();
    this.session.update((s) => ({ ...s, isCustomSession: false }));
    await this.store.setActiveTimerOptionId(option.id);
  }

  updateSettings(partial: Partial<HomeTimerSettings>): void {
    this.settings.update((prev) => ({ ...prev, ...partial }));
  }

  private async finishTimerNatural(): Promise<void> {
    if (this.isFinishing) return;
    this.isFinishing = true;

    try {
      const completedSeconds = Math.max(0, this.session().totalSeconds);
      this.resetToPresetState();

      if (completedSeconds > 0) {
        await this.recordSession(completedSeconds);
        this.playSound();
      }
    } finally {
      this.isFinishing = false;
    }
  }

  private resetToPresetState(): void {
    this.clearRunTimers();
    const presetSeconds = this.resolvePresetSeconds();
    this.session.set({
      totalSeconds: presetSeconds,
      timeLeft: presetSeconds,
      isRunning: false,
      isCustomSession: false,
    });
  }

  private async recordSession(valueSeconds: number): Promise<void> {
    const record: TimerRecord = {
      value: valueSeconds,
      startTimestamp: Date.now() - valueSeconds * 1000,
      labelId: this.activePreset()?.activePreset.labelId ?? null,
      dateTimeMode: 'DATE_AND_TIME',
    };
    await this.store.addTimerRecord(record);
  }

  private resolvePresetSeconds(): number {
    const optionValue = this.activeTimerOption()?.value;
    return optionValue ? optionValue * SECONDS_PER_MINUTE : DEFAULT_INITIAL_TIME_SECONDS;
  }

  private clearTickIntervalOnly(): void {
    if (this.tickIntervalId !== null) {
      clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
  }

  private clearRunTimers(): void {
    this.clearTickIntervalOnly();
    this.deadlineMs = null;
    this.remainingMillisOnPause = null;
  }

  ngOnDestroy(): void {
    this.clearRunTimers();
  }

  private playSound() {
    const audioPath = './sounds/timer-finish.mp3';
    console.log(`[Timer] Attempting to load and play sound from: ${audioPath}`);

    const audio = new Audio(audioPath);

    audio
      .play()
      .then(() => {
        console.log('[Timer] Audio playback started successfully.');
      })
      .catch((error) => {
        console.error('[Timer] Audio playback failed. Details:', error);
        console.warn(
          `[Timer] Troubleshooting: Ensure the file exists and is accessible at http://localhost:4200${audioPath}`,
        );
      });
  }

}


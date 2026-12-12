import { Component, inject, signal } from '@angular/core';
import { Label, TimerOption } from '../model';
import { PresetPickerSheetComponent, PresetSheetMode } from './preset-picker-sheet.component';
import { argbToCssHex } from './time-format.util';
import { TimerDialComponent } from './timer-dial.component';
import { TimerSessionService } from './timer-session.service';

@Component({
  selector: 'app-focus-desk',
  standalone: true,
  imports: [TimerDialComponent, PresetPickerSheetComponent],
  styles: `
    .desk {
      box-sizing: border-box;
      height: calc(100dvh - 61px - env(safe-area-inset-top, 0px));
      padding: 1rem 1rem calc(1rem + env(safe-area-inset-bottom, 0px));
      max-width: 960px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
    }

    .content {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      transition: filter 150ms ease;
    }

    .desk.modal-open .content {
      filter: blur(20px);
      pointer-events: none;
    }

    .bottom-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .icon-btn {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .icon-btn:hover,
    .label-btn:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .label-btn {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      border: 0;
      border-radius: 999px;
      padding: 0.6rem 1rem;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.95rem;
      cursor: pointer;
    }

    .label-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--mat-sys-primary, #4f46e5);
      flex: none;
    }
  `,
  template: `
    <section class="desk" [class.modal-open]="sheetMode() !== 'NONE'">
      <div class="content">
        <app-timer-dial
          [timeLeft]="sessionService.session().timeLeft"
          [totalSeconds]="sessionService.session().totalSeconds"
          [isRunning]="sessionService.session().isRunning"
          [showHints]="sessionService.settings().isHintsEnabled"
          [showDot]="sessionService.settings().isDotEnabled"
          [startIconEnabled]="sessionService.settings().isStartIconEnabled"
          [doubleClickEnabled]="sessionService.settings().isDoubleClickEnabled"
          [swipeBottomEnabled]="sessionService.settings().isSwipeBottomEnabled"
          (toggleRequested)="sessionService.toggleTimer()"
          (resetRequested)="sessionService.resetTimer()"
          (addMinuteRequested)="sessionService.addMinute()"
          (finishRequested)="sessionService.finishCurrentSession()"
        />

        @if (
          sessionService.settings().isTimerButtonEnabled ||
          sessionService.settings().isLabelButtonEnabled
        ) {
          <div class="bottom-controls">
            @if (sessionService.settings().isTimerButtonEnabled) {
              <button
                type="button"
                class="icon-btn"
                aria-label="Choose timer"
                title="Choose timer"
                (click)="sheetMode.set('TIMERS')"
              >
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"
                  />
                </svg>
              </button>
            }

            @if (sessionService.settings().isLabelButtonEnabled) {
              <button
                type="button"
                class="label-btn"
                aria-label="Choose label"
                (click)="sheetMode.set('LABELS')"
              >
                <span
                  class="label-dot"
                  [style.background]="
                    sessionService.activeLabel()
                      ? argbToCssHex(sessionService.activeLabel()!.color.colorArgb)
                      : ''
                  "
                ></span>
                <span>{{ sessionService.activeLabel()?.label?.name ?? 'No label' }}</span>
              </button>
            }
          </div>
        }
      </div>

      <app-preset-picker-sheet
        [mode]="sheetMode()"
        [labels]="sessionService.visibleLabels()"
        [timerOptions]="sessionService.timerOptions()"
        [activeLabelId]="sessionService.activeLabel()?.label?.id ?? null"
        [activeTimerId]="sessionService.activeTimerOption()?.id ?? null"
        (labelPicked)="onLabelPicked($event)"
        (timerPicked)="onTimerPicked($event)"
        (dismissed)="sheetMode.set('NONE')"
      />
    </section>
  `,
})
export class FocusDeskComponent {
  protected readonly sessionService = inject(TimerSessionService);
  protected readonly sheetMode = signal<PresetSheetMode>('NONE');
  protected readonly argbToCssHex = argbToCssHex;

  protected onLabelPicked(label: Label): void {
    void this.sessionService.selectLabel(label);
    this.sheetMode.set('NONE');
  }

  protected onTimerPicked(option: TimerOption): void {
    void this.sessionService.selectTimerOption(option);
    this.sheetMode.set('NONE');
  }
}

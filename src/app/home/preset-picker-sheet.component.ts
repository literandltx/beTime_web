import { Component, input, output } from '@angular/core';
import { LabelWithColor, TimerOption } from '../model';
import { argbToCssHex } from './time-format.util';
import { TimerCardComponent } from '../preset/timers/timer-card.component';

export type PresetSheetMode = 'NONE' | 'LABELS' | 'TIMERS';

@Component({
  selector: 'app-preset-picker-sheet',
  standalone: true,
  imports: [TimerCardComponent],
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 20;
      background: color-mix(in srgb, black 35%, transparent);
      display: grid;
      place-items: center;
      padding: 1rem;
    }

    .sheet {
      width: min(440px, 100%);
      border-radius: 1.25rem;
      padding: 1.25rem;
      background: var(--mat-sys-surface-container-high, Canvas);
      color: inherit;
      box-shadow: 0 12px 32px color-mix(in srgb, black 22%, transparent);
    }

    .sheet-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
    }

    .sheet-title {
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
    }

    .close-btn {
      border: 0;
      background: transparent;
      color: inherit;
      font-size: 1.1rem;
      cursor: pointer;
      padding: 0.25rem 0.5rem;
    }

    .chip-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
    }

    .timer-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.25rem;
      align-items: center;
    }

    .choice-chip {
      --label-color: var(--mat-sys-primary, #4f46e5);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 0.875rem;
      padding: 0.65rem 0.95rem;
      font-size: 0.875rem;
      font-weight: 500;
      border: 1px solid var(--label-color);
      background: var(--mat-sys-surface-container-low, transparent);
      color: inherit;
      cursor: pointer;
    }

    .choice-chip.selected {
      color: var(--label-color);
      border-color: var(--label-color);
      box-shadow: inset 0 0 0 1px var(--label-color);
      font-weight: 700;
    }
  `,
  template: `
    @if (mode() !== 'NONE') {
      <div class="backdrop" (click)="dismissed.emit()">
        <div class="sheet" (click)="$event.stopPropagation()">
          <div class="sheet-header">
            <h2 class="sheet-title">
              {{ mode() === 'LABELS' ? 'Choose a label' : 'Choose a timer' }}
            </h2>
            <button type="button" class="close-btn" aria-label="Close" (click)="dismissed.emit()">
              ✕
            </button>
          </div>

          @if (mode() === 'LABELS') {
            <div class="chip-grid">
              @for (item of labels(); track item.label.id ?? item.label.name) {
                <button
                  type="button"
                  class="choice-chip"
                  [class.selected]="item.label.id === activeLabelId()"
                  [style.--label-color]="argbToCssHex(item.color.colorArgb)"
                  (click)="labelPicked.emit(item.label)"
                >
                  <span>{{ item.label.name }}</span>
                </button>
              }
            </div>
          } @else {
            <div class="timer-grid">
              @for (opt of timerOptions(); track opt.id ?? opt.value) {
                <app-timer-card
                  [text]="opt.value + ' min'"
                  [isActive]="opt.id === activeTimerId()"
                  (selectClick)="timerPicked.emit(opt)"
                />
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class PresetPickerSheetComponent {
  readonly mode = input<PresetSheetMode>('NONE');
  readonly labels = input<LabelWithColor[]>([]);
  readonly timerOptions = input<TimerOption[]>([]);
  readonly activeLabelId = input<number | null>(null);
  readonly activeTimerId = input<number | null>(null);

  readonly labelPicked = output<LabelWithColor['label']>();
  readonly timerPicked = output<TimerOption>();
  readonly dismissed = output<void>();

  protected readonly argbToCssHex = argbToCssHex;
}

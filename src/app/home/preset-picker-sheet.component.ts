import { Component, input, output } from '@angular/core';
import { LabelWithColor, TimerOption } from '../model';
import { argbToCssHex } from './time-format.util';
import { TimerCardComponent } from '../preset/timers_timer-card.component';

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
      border-radius: 999px;
      padding: 0.45rem 0.9rem;
      font-size: 0.875rem;
      border: 1.5px solid color-mix(in srgb, currentColor 24%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .choice-chip.selected {
      background: var(--mat-sys-primary-container, #e0e7ff);
      color: var(--mat-sys-on-primary-container, #1e1b4b);
      font-weight: 600;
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
                  [style.borderColor]="argbToCssHex(item.color.colorArgb)"
                  (click)="labelPicked.emit(item.label)"
                >
                  {{ item.label.name }}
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

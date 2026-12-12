import { Component, computed, effect, input, output, signal } from '@angular/core';
import { DateTimePickMode, LabelWithColor } from '../model';
import { formatRecordTimestamp } from './record-card.component';
import { argbToCssHex } from '../home/time-format.util';

export interface RecordEditorSubmitPayload {
  durationSeconds: number;
  startTimestamp: number;
  labelId: number | null;
  dateTimeMode: DateTimePickMode;
}

function toDatetimeLocalValue(ms: number): string {
  if (!ms || ms <= 0) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

@Component({
  selector: 'app-record-editor-card',
  standalone: true,
  styles: `
    .editor-card {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.9rem 1rem;
      border-radius: 0.875rem;
      border: 1.5px solid var(--mat-sys-primary, #4f46e5);
      background: var(--mat-sys-surface-container, transparent);
    }

    .top-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .duration-input {
      flex: 1;
      min-width: 0;
      padding: 0.5rem 0.7rem;
      border-radius: 0.6rem;
      border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
      background: transparent;
      color: inherit;
      font-size: 1rem;
    }

    .action-btn {
      border-radius: 0.6rem;
      padding: 0.45rem 0.75rem;
      font-size: 0.85rem;
      font-weight: 500;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .action-btn.primary {
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      border-color: transparent;
    }

    .action-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .dt-group {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      flex-wrap: wrap;
    }

    .dt-input,
    .mode-select,
    .label-select {
      padding: 0.35rem 0.55rem;
      border-radius: 0.5rem;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: var(--mat-sys-surface-container-high, Canvas);
      color: inherit;
      font-size: 0.8rem;
    }

    .label-preview {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.8rem;
    }

    .dot {
      width: 0.55rem;
      height: 0.55rem;
      border-radius: 999px;
    }
  `,
  template: `
    <div class="editor-card">
      <div class="top-row">
        <input
          type="number"
          min="0"
          step="1"
          class="duration-input"
          [placeholder]="durationPlaceholder()"
          [value]="minutesText()"
          (input)="onMinutesInput($event)"
          (keydown.enter)="confirm()"
          (keydown.escape)="cancelled.emit()"
        />

        <button
          type="button"
          class="action-btn primary"
          [disabled]="!isConfirmEnabled()"
          (click)="confirm()"
        >
          Save
        </button>
        <button type="button" class="action-btn" (click)="cancelled.emit()">Cancel</button>
      </div>

      <div class="meta-row">
        <div class="dt-group">
          <input
            type="datetime-local"
            class="dt-input"
            [value]="datetimeLocalInput()"
            (change)="onDatetimeChange($event)"
          />

          <select
            class="mode-select"
            aria-label="Date time display mode"
            [value]="dateTimeMode()"
            (change)="onModeChange($event)"
          >
            <option value="DATE_AND_TIME">Date &amp; time</option>
            <option value="DATE_ONLY">Date only</option>
            <option value="TIME_ONLY">Time only</option>
          </select>

          @if (timestamp() > 0) {
            <button type="button" class="action-btn" (click)="timestamp.set(0)">Clear date</button>
          }
        </div>

        <div class="label-preview">
          <span
            class="dot"
            [style.background]="
              selectedLabel() ? argbToCssHex(selectedLabel()!.color.colorArgb) : 'currentColor'
            "
          ></span>
          <select class="label-select" aria-label="Record label" (change)="onLabelChange($event)">
            <option value="" [selected]="selectedLabelId() === null">No label</option>
            @for (item of labels(); track item.label.id ?? item.label.name) {
              <option [value]="item.label.id" [selected]="item.label.id === selectedLabelId()">
                {{ item.label.name }}
              </option>
            }
          </select>
        </div>
      </div>

      @if (timestamp() > 0) {
        <span class="dt-group" style="font-size: 0.72rem; opacity: 0.68;">
          Preview: {{ formatRecordTimestamp(timestamp(), dateTimeMode(), use24Hour()) }}
        </span>
      }
    </div>
  `,
})
export class RecordEditorCardComponent {
  readonly initialValueSeconds = input<number>(0);
  readonly initialStartTimestamp = input<number>(0);
  readonly initialLabelId = input<number | null>(null);
  readonly initialDateTimeMode = input<DateTimePickMode>('DATE_AND_TIME');
  readonly labels = input<LabelWithColor[]>([]);
  readonly use24Hour = input<boolean>(true);

  readonly confirmed = output<RecordEditorSubmitPayload>();
  readonly cancelled = output<void>();

  protected readonly minutesText = signal<string>('');
  protected readonly timestamp = signal<number>(0);
  protected readonly selectedLabelId = signal<number | null>(null);
  protected readonly dateTimeMode = signal<DateTimePickMode>('DATE_AND_TIME');

  protected readonly formatRecordTimestamp = formatRecordTimestamp;
  protected readonly argbToCssHex = argbToCssHex;

  constructor() {
    effect(() => {
      const secs = this.initialValueSeconds();
      this.minutesText.set(secs > 0 ? String(Math.floor(secs / 60)) : '');
    });

    effect(() => {
      this.timestamp.set(this.initialStartTimestamp());
    });

    effect(() => {
      this.selectedLabelId.set(this.initialLabelId());
    });

    effect(() => {
      this.dateTimeMode.set(this.initialDateTimeMode());
    });
  }

  protected readonly selectedLabel = computed(() => {
    const id = this.selectedLabelId();
    if (id === null) return null;
    return this.labels().find((l) => l.label.id === id) ?? null;
  });

  protected readonly isUncertainSelected = computed(
    () => this.selectedLabel()?.label.isUncertainOnly === true,
  );

  protected readonly parsedMinutes = computed(() => {
    const raw = this.minutesText().trim();
    if (!raw) return 0;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  });

  private readonly initialMinutesText = computed(() => {
    const secs = this.initialValueSeconds();
    return secs > 0 ? String(Math.floor(secs / 60)) : '';
  });

  protected readonly effectiveSeconds = computed(() => {
    const initial = this.initialValueSeconds();
    if (initial > 0 && this.minutesText() === this.initialMinutesText()) return initial;
    return this.parsedMinutes() * 60;
  });

  protected readonly isConfirmEnabled = computed(
    () => this.isUncertainSelected() || this.effectiveSeconds() > 0,
  );

  protected readonly durationPlaceholder = computed(() =>
    this.isUncertainSelected() ? 'Duration in min (optional)' : 'Duration in minutes',
  );

  protected readonly datetimeLocalInput = computed(() => toDatetimeLocalValue(this.timestamp()));

  protected onMinutesInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.minutesText.set(inputEl.value);
  }

  protected onDatetimeChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (!inputEl.value) {
      this.timestamp.set(0);
      return;
    }
    const parsed = Date.parse(inputEl.value);
    if (!Number.isNaN(parsed)) {
      this.timestamp.set(parsed);
    }
  }

  protected onModeChange(event: Event): void {
    const selectEl = event.target as HTMLSelectElement;
    this.dateTimeMode.set(selectEl.value as DateTimePickMode);
  }

  protected onLabelChange(event: Event): void {
    const selectEl = event.target as HTMLSelectElement;
    const val = selectEl.value;
    this.selectedLabelId.set(val === '' ? null : Number(val));
  }

  protected confirm(): void {
    if (!this.isConfirmEnabled()) return;
    this.confirmed.emit({
      durationSeconds: this.effectiveSeconds(),
      startTimestamp: this.timestamp(),
      labelId: this.selectedLabelId(),
      dateTimeMode: this.dateTimeMode(),
    });
  }
}

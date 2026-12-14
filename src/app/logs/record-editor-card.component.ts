import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DateTimePickMode, LabelWithColor } from '../model';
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
      padding: 0.95rem 1rem;
      border-radius: 0.875rem;
      border: 1.5px solid var(--mat-sys-primary, #d9a426);
      background: var(--mat-sys-surface-container, #171a1c);
      color: var(--mat-sys-on-surface, #eceef0);
    }

    .top-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .duration-input {
      flex: 1;
      min-width: 0;
      height: 2.35rem;
      padding: 0 0.8rem;
      border-radius: 0.65rem;
      border: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 18%, transparent));
      background: var(
        --mat-sys-surface-container-low,
        color-mix(in srgb, currentColor 4%, transparent)
      );
      color: inherit;
      font-size: 0.92rem;
      outline: none;
      transition: border-color 140ms ease;
    }

    .duration-input:focus {
      border-color: var(--mat-sys-primary, #d9a426);
    }

    .action-btn {
      height: 2.35rem;
      padding: 0 0.9rem;
      border-radius: 0.65rem;
      font-size: 0.84rem;
      font-weight: 500;
      border: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 18%, transparent));
      background: transparent;
      color: inherit;
      cursor: pointer;
      white-space: nowrap;
      transition:
        background 140ms ease,
        border-color 140ms ease;
    }

    .action-btn:hover:not(:disabled) {
      background: color-mix(in srgb, currentColor 7%, transparent);
    }

    .action-btn.primary {
      background: var(--mat-sys-primary, #d9a426);
      color: var(--mat-sys-on-primary, #1b1504);
      border-color: transparent;
      font-weight: 600;
    }

    .action-btn.primary:hover:not(:disabled) {
      filter: brightness(1.08);
    }

    .action-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .dt-group {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      flex-wrap: wrap;
    }

    .dt-input {
      height: 2.1rem;
      padding: 0 0.65rem;
      border-radius: 0.65rem;
      border: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 18%, transparent));
      background: var(
        --mat-sys-surface-container-low,
        color-mix(in srgb, currentColor 4%, transparent)
      );
      color: inherit;
      font-size: 0.8rem;
      font-family: inherit;
      font-variant-numeric: tabular-nums;
      outline: none;
      transition:
        border-color 140ms ease,
        background 140ms ease;
    }

    .dt-input:hover {
      background: color-mix(in srgb, currentColor 7%, transparent);
    }

    .dt-input:focus {
      border-color: var(--mat-sys-primary, #d9a426);
    }

    .mode-select,
    .label-trigger {
      height: 2.1rem;
      padding: 0 0.65rem;
      border-radius: 0.65rem;
      border: 0;
      background: transparent;
      color: inherit;
      font-size: 0.8rem;
      font-family: inherit;
      outline: none;
      cursor: pointer;
      transition: background 140ms ease;
    }

    .mode-select {
      appearance: none;
      -webkit-appearance: none;
    }

    .mode-select:hover,
    .label-trigger:hover {
      background: color-mix(in srgb, currentColor 7%, transparent);
    }

    .clear-btn {
      height: 2.1rem;
      padding: 0 0.6rem;
      border: 0;
      border-radius: 0.65rem;
      background: transparent;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 65%, transparent));
      font-size: 0.78rem;
      font-weight: 500;
      cursor: pointer;
      transition:
        background 140ms ease,
        color 140ms ease;
    }

    .clear-btn:hover {
      background: color-mix(in srgb, currentColor 7%, transparent);
      color: inherit;
    }

    .label-picker {
      position: relative;
      margin-left: auto;
    }

    .label-trigger {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-weight: 500;
    }

    .label-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 0.3rem);
      z-index: 25;
      min-width: 11rem;
      max-height: 14rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      padding: 0.25rem;
      border-radius: 0.7rem;
      border: 0;
      background: var(--mat-sys-surface-container-high, #222629);
      box-shadow: 0 10px 24px color-mix(in srgb, black 35%, transparent);
    }

    .label-option {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      width: 100%;
      border: 0;
      border-radius: 0.5rem;
      padding: 0.45rem 0.6rem;
      background: transparent;
      color: inherit;
      font-size: 0.8rem;
      text-align: left;
      cursor: pointer;
    }

    .label-option:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .label-option.selected {
      background: color-mix(in srgb, var(--mat-sys-primary, #d9a426) 16%, transparent);
      font-weight: 600;
    }

    .dot {
      width: 0.55rem;
      height: 0.55rem;
      border-radius: 999px;
      flex-shrink: 0;
    }
  `,
  template: `
    <div class="editor-card">
      <div class="top-row">
        <input
          type="text"
          inputmode="numeric"
          pattern="[0-9]*"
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
            aria-label="Start date and time"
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

          <button type="button" class="clear-btn" (click)="timestamp.set(0)">Clear</button>
        </div>

        <div class="label-picker">
          <button
            type="button"
            class="label-trigger"
            [class.open]="labelMenuOpen()"
            aria-haspopup="listbox"
            [attr.aria-expanded]="labelMenuOpen()"
            (click)="labelMenuOpen.set(!labelMenuOpen())"
          >
            <span
              class="dot"
              [style.background]="
                selectedLabel() ? argbToCssHex(selectedLabel()!.color.colorArgb) : 'currentColor'
              "
            ></span>
            <span>{{ selectedLabel()?.label?.name ?? 'No label' }}</span>
          </button>

          @if (labelMenuOpen()) {
            <div class="label-menu" role="listbox" aria-label="Record label">
              <button
                type="button"
                role="option"
                class="label-option"
                [class.selected]="selectedLabelId() === null"
                [attr.aria-selected]="selectedLabelId() === null"
                (click)="selectLabel(null)"
              >
                <span class="dot" style="background: currentColor; opacity: 0.45;"></span>
                <span>No label</span>
              </button>

              @for (item of labels(); track item.label.id ?? item.label.name) {
                <button
                  type="button"
                  role="option"
                  class="label-option"
                  [class.selected]="item.label.id === selectedLabelId()"
                  [attr.aria-selected]="item.label.id === selectedLabelId()"
                  (click)="selectLabel(item.label.id ?? null)"
                >
                  <span class="dot" [style.background]="argbToCssHex(item.color.colorArgb)"></span>
                  <span>{{ item.label.name }}</span>
                </button>
              }
            </div>
          }
        </div>
      </div>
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
  protected readonly labelMenuOpen = signal<boolean>(false);

  protected readonly argbToCssHex = argbToCssHex;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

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

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.labelMenuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.labelMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.labelMenuOpen.set(false);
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

  protected selectLabel(id: number | null): void {
    this.selectedLabelId.set(id);
    this.labelMenuOpen.set(false);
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

import { Component, effect, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-editor-timer-card',
  standalone: true,
  styles: `
    .editor-timer-card {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.9rem 1rem;
      border-radius: 0.875rem;
      border: 1.5px solid var(--mat-sys-primary, #4f46e5);
      background: var(--mat-sys-surface-container, transparent);
    }

    .minutes-input {
      flex: 1;
      min-width: 0;
      padding: 0.5rem 0.7rem;
      border-radius: 0.6rem;
      border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
      background: transparent;
      color: inherit;
      font-size: 1rem;
    }

    .btn {
      border-radius: 0.6rem;
      padding: 0.45rem 0.75rem;
      font-size: 0.85rem;
      font-weight: 500;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .btn.primary {
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      border-color: transparent;
    }

    .btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  `,
  template: `
    <div class="editor-timer-card">
      <input
        type="number"
        min="1"
        step="1"
        class="minutes-input"
        [placeholder]="placeholder()"
        [value]="valueText()"
        (input)="onInput($event)"
        (keydown.enter)="submit()"
        (keydown.escape)="cancelled.emit()"
      />
      <button
        type="button"
        class="btn primary"
        [disabled]="parsedValue() === null || parsedValue()! <= 0"
        (click)="submit()"
      >
        Save
      </button>
      <button type="button" class="btn" (click)="cancelled.emit()">
        Cancel
      </button>
    </div>
  `,
})
export class TimerEditorCardComponent {
  readonly initialValue = input<number>(25);
  readonly placeholder = input<string>('Minutes');

  readonly confirmed = output<number>();
  readonly cancelled = output<void>();

  protected readonly valueText = signal<string>('');

  constructor() {
    effect(() => {
      const val = this.initialValue();
      this.valueText.set(val === 0 ? '' : String(val));
    });
  }

  protected parsedValue(): number | null {
    const trimmed = this.valueText().trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isInteger(num) ? num : null;
  }

  protected onInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    this.valueText.set(el.value);
  }

  protected submit(): void {
    const val = this.parsedValue();
    if (val !== null && val > 0) {
      this.confirmed.emit(val);
    }
  }
}

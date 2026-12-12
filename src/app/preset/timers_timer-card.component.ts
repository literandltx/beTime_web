import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-timer-card',
  standalone: true,
  styles: `
    .timer-card-wrap {
      position: relative;
      display: inline-flex;
      padding-top: 0.4rem;
      padding-right: 0.4rem;
    }

    .timer-chip {
      border: 1px solid var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 18%, transparent));
      background: var(--mat-sys-surface-container-low, transparent);
      color: inherit;
      border-radius: 0.875rem;
      padding: 0.75rem 1.05rem;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
    }

    .timer-chip.active {
      border-color: var(--mat-sys-primary, #4f46e5);
      background: var(--mat-sys-primary-container, #e0e7ff);
      color: var(--mat-sys-on-primary-container, #1e1b4b);
    }

    .delete-badge {
      position: absolute;
      top: 0;
      right: 0;
      width: 1.25rem;
      height: 1.25rem;
      border-radius: 999px;
      border: 0;
      background: var(--mat-sys-error, #dc2626);
      color: var(--mat-sys-on-error, #ffffff);
      font-size: 0.7rem;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
  `,
  template: `
    <div class="timer-card-wrap">
      <button
        type="button"
        class="timer-chip"
        [class.active]="isActive()"
        (click)="selectClick.emit()"
      >
        {{ text() }}
      </button>

      @if (isEditing()) {
        <button
          type="button"
          class="delete-badge"
          aria-label="Delete timer option"
          (click)="$event.stopPropagation(); deleteClick.emit()"
        >
          ✕
        </button>
      }
    </div>
  `,
})
export class TimerCardComponent {
  readonly text = input.required<string>();
  readonly isEditing = input<boolean>(false);
  readonly isActive = input<boolean>(false);

  readonly selectClick = output<void>();
  readonly deleteClick = output<void>();
}

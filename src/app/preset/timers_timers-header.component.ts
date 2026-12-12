import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-timers-header',
  standalone: true,
  styles: `
    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .section-title {
      margin: 0;
      font-size: 1.35rem;
      font-weight: 600;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .btn {
      border-radius: 0.65rem;
      padding: 0.45rem 0.8rem;
      font-size: 0.85rem;
      font-weight: 500;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .btn:not(.primary):hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .btn.primary {
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      border-color: transparent;
    }
  `,
  template: `
    <div class="section-header">
      <h2 class="section-title">Timers</h2>

      <div class="header-actions">
        <button type="button" class="btn primary" (click)="startAddClick.emit()">+ Add</button>
        <button
          type="button"
          class="btn"
          aria-label="Toggle edit timer options"
          [attr.aria-pressed]="isEditing()"
          (click)="editClick.emit()"
        >
          {{ isEditing() ? 'Done' : 'Edit' }}
        </button>
      </div>
    </div>
  `,
})
export class TimersHeaderComponent {
  readonly isEditing = input<boolean>(false);

  readonly startAddClick = output<void>();
  readonly editClick = output<void>();
}

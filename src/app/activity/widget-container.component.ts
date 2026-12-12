import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-widget-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }

    .widget {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.75rem;
      border-radius: 0.875rem;
      border: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 14%, transparent));
      background: var(--mat-sys-surface-container-low, transparent);
      height: clamp(380px, calc((100dvh - 61px - 4rem) / 2), 580px);
    }

    @media (orientation: landscape) and (max-height: 600px) {
      .widget {
        height: max(340px, calc(100dvh - 61px - 4rem));
      }
    }

    .widget.editing {
      border-color: var(--mat-sys-primary, #4f46e5);
    }

    .edit-bar {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 14%, transparent));
    }

    .edit-label {
      flex: 1;
      font-size: 0.9rem;
      color: var(--mat-sys-primary, #4f46e5);
    }

    .move-btn {
      border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
      background: transparent;
      color: var(--mat-sys-primary, #4f46e5);
      border-radius: 0.6rem;
      width: 2.25rem;
      height: 2rem;
      cursor: pointer;
    }

    .move-btn:disabled {
      color: color-mix(in srgb, currentColor 40%, transparent);
      cursor: not-allowed;
    }

    .body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
  `,
  template: `
    <section class="widget" [class.editing]="isEditing()">
      @if (isEditing()) {
        <div class="edit-bar">
          <span class="edit-label">Reorder widget</span>
          <button
            type="button"
            class="move-btn"
            aria-label="Move widget up"
            [disabled]="!canMoveUp()"
            (click)="moveUp.emit()"
          >
            ▲
          </button>
          <button
            type="button"
            class="move-btn"
            aria-label="Move widget down"
            [disabled]="!canMoveDown()"
            (click)="moveDown.emit()"
          >
            ▼
          </button>
        </div>
      }
      <div class="body"><ng-content /></div>
    </section>
  `,
})
export class WidgetContainerComponent {
  readonly isEditing = input<boolean>(false);
  readonly canMoveUp = input<boolean>(true);
  readonly canMoveDown = input<boolean>(true);

  readonly moveUp = output<void>();
  readonly moveDown = output<void>();
}

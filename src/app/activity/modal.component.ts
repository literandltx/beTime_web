import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 30;
      background: color-mix(in srgb, black 45%, transparent);
      display: grid;
      place-items: center;
      padding: 1rem;
    }

    .sheet {
      width: min(440px, 100%);
      max-height: calc(100dvh - 2rem);
      overflow-y: auto;
      box-sizing: border-box;
      border-radius: 1.25rem;
      padding: 1.25rem;
      background: var(--mat-sys-surface-container-high, Canvas);
      color: var(--mat-sys-on-surface, inherit);
      box-shadow: 0 12px 32px color-mix(in srgb, black 30%, transparent);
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
  `,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="dismissed.emit()">
        <div
          class="sheet"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="title()"
          (click)="$event.stopPropagation()"
        >
          <div class="sheet-header">
            <h2 class="sheet-title">{{ title() }}</h2>
            <button type="button" class="close-btn" aria-label="Close" (click)="dismissed.emit()">
              ✕
            </button>
          </div>
          <ng-content />
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly open = input<boolean>(false);
  readonly title = input<string>('');
  readonly dismissed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.dismissed.emit();
  }
}

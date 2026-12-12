import { Component, ElementRef, HostListener, inject, output, signal } from '@angular/core';

@Component({
  selector: 'app-labels-header',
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
      position: relative;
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

    .dropdown-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 0.3rem);
      z-index: 15;
      min-width: 9.5rem;
      display: flex;
      flex-direction: column;
      padding: 0.25rem;
      border-radius: 0.65rem;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      background: var(--mat-sys-surface-container-high, Canvas);
      box-shadow: 0 8px 20px color-mix(in srgb, black 18%, transparent);
    }

    .dropdown-item {
      border: 0;
      background: transparent;
      color: inherit;
      text-align: left;
      padding: 0.5rem 0.7rem;
      border-radius: 0.45rem;
      font-size: 0.85rem;
      cursor: pointer;
    }

    .dropdown-item:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }
  `,
  template: `
    <div class="section-header">
      <h2 class="section-title">Labels</h2>

      <div class="header-actions">
        <button type="button" class="btn primary" (click)="startAddClick.emit()">+ Add</button>

        <button
          type="button"
          class="btn"
          aria-label="More label options"
          aria-haspopup="menu"
          [attr.aria-expanded]="menuOpen()"
          (click)="menuOpen.set(!menuOpen())"
        >
          ⋮
        </button>

        @if (menuOpen()) {
          <div class="dropdown-menu" role="menu">
            <button type="button" class="dropdown-item" role="menuitem" (click)="onArchive()">
              Archive
            </button>
            <button type="button" class="dropdown-item" role="menuitem" (click)="onColors()">
              Colors
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class LabelsHeaderComponent {
  readonly startAddClick = output<void>();
  readonly openArchiveClick = output<void>();
  readonly openColorPickerClick = output<void>();

  protected readonly menuOpen = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  protected onArchive(): void {
    this.menuOpen.set(false);
    this.openArchiveClick.emit();
  }

  protected onColors(): void {
    this.menuOpen.set(false);
    this.openColorPickerClick.emit();
  }
}

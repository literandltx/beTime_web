import { Component, ElementRef, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { LabelWithColor } from '../model';
import { argbToCssHex } from '../home/time-format.util';

@Component({
  selector: 'app-label-card',
  standalone: true,
  styles: `
    .label-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.9rem 1rem;
      border-radius: 0.875rem;
      border: 1px solid var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 14%, transparent));
      background: var(--mat-sys-surface-container-low, transparent);
      cursor: pointer;
    }

    .label-card:focus-visible {
      outline: 2px solid var(--mat-sys-primary, #4f46e5);
      outline-offset: 2px;
    }

    .label-card.active {
      border-color: var(--mat-sys-primary, #4f46e5);
      background: color-mix(in srgb, var(--mat-sys-primary, #4f46e5) 7%, transparent);
    }

    .label-card.sub-label {
      margin-left: 1.5rem;
      padding: 0.7rem 0.9rem;
      font-size: 0.9rem;
    }

    .sub-arrow {
      opacity: 0.65;
      font-size: 0.85rem;
    }

    .order-btns {
      display: inline-flex;
      flex-direction: column;
      gap: 0.05rem;
    }

    .order-btn {
      border: 0;
      background: transparent;
      color: inherit;
      opacity: 0.55;
      font-size: 0.6rem;
      line-height: 1;
      padding: 0.05rem 0.2rem;
      cursor: pointer;
    }

    .order-btn:hover {
      opacity: 1;
    }

    .color-dot {
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .label-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }

    .menu-wrap {
      position: relative;
    }

    .icon-btn {
      border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
      background: transparent;
      color: inherit;
      border-radius: 0.6rem;
      padding: 0.35rem 0.55rem;
      cursor: pointer;
      font-size: 0.85rem;
    }

    .icon-btn:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .menu-popover {
      position: absolute;
      right: 0;
      top: calc(100% + 0.25rem);
      z-index: 15;
      min-width: 8.5rem;
      display: flex;
      flex-direction: column;
      border-radius: 0.65rem;
      padding: 0.25rem;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      background: var(--mat-sys-surface-container-high, Canvas);
      box-shadow: 0 8px 20px color-mix(in srgb, black 18%, transparent);
    }

    .menu-item {
      border: 0;
      background: transparent;
      color: inherit;
      text-align: left;
      padding: 0.45rem 0.65rem;
      border-radius: 0.45rem;
      font-size: 0.85rem;
      cursor: pointer;
    }

    .menu-item:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .menu-item.danger {
      color: var(--mat-sys-error, #dc2626);
    }
  `,
  template: `
    <div
      class="label-card"
      role="button"
      tabindex="0"
      [class.active]="isActive()"
      [class.sub-label]="isSubLabel()"
      [attr.aria-pressed]="isActive()"
      (click)="onCardClick($event)"
      (keydown.enter)="onCardKey($event)"
    >
      @if (isSubLabel()) {
        <span class="sub-arrow" aria-hidden="true">↳</span>
      }

      <div class="order-btns">
        <button
          type="button"
          class="order-btn"
          aria-label="Move label up"
          (click)="moveUpRequested.emit()"
        >
          ▲
        </button>
        <button
          type="button"
          class="order-btn"
          aria-label="Move label down"
          (click)="moveDownRequested.emit()"
        >
          ▼
        </button>
      </div>

      <span
        class="color-dot"
        [style.background]="argbToCssHex(label().color.colorArgb)"
      ></span>

      <span class="label-name">{{ label().label.name }}</span>

      @if (!isSubLabel() && hasSubLabels()) {
        <button
          type="button"
          class="icon-btn collapse-btn"
          [attr.aria-label]="isSubLabelsCollapsed() ? 'Expand sub-labels' : 'Collapse sub-labels'"
          [attr.aria-expanded]="!isSubLabelsCollapsed()"
          (click)="toggleCollapseSubLabels.emit()"
        >
          {{ isSubLabelsCollapsed() ? '▾' : '▴' }}
        </button>
      }

      <div class="menu-wrap">
        <button
          type="button"
          class="icon-btn"
          aria-label="Label options"
          aria-haspopup="menu"
          [attr.aria-expanded]="menuOpen()"
          (click)="menuOpen.set(!menuOpen())"
        >
          ⋮
        </button>

        @if (menuOpen()) {
          <div class="menu-popover" role="menu">
            <button type="button" class="menu-item" role="menuitem" (click)="onEdit()">
              Edit
            </button>
            @if (!isSubLabel()) {
              <button type="button" class="menu-item" role="menuitem" (click)="onAddSubLabel()">
                Add sub-label
              </button>
            }
            <button type="button" class="menu-item" role="menuitem" (click)="onArchive()">
              Archive
            </button>
            <button type="button" class="menu-item danger" role="menuitem" (click)="onDelete()">
              Delete
            </button>
          </div>
        }
      </div>
    </div>
  `,
})
export class LabelCardComponent {
  readonly label = input.required<LabelWithColor>();
  readonly isActive = input<boolean>(false);
  readonly hasSubLabels = input<boolean>(false);
  readonly isSubLabelsCollapsed = input<boolean>(false);

  readonly editRequested = output<void>();
  readonly deleteRequested = output<void>();
  readonly archiveRequested = output<void>();
  readonly toggleRequested = output<void>();
  readonly toggleCollapseSubLabels = output<void>();
  readonly addSubLabelRequested = output<void>();
  readonly moveUpRequested = output<void>();
  readonly moveDownRequested = output<void>();

  protected readonly menuOpen = signal(false);
  protected readonly argbToCssHex = argbToCssHex;
  protected readonly isSubLabel = computed(() => this.label().label.parentId !== null);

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

  protected onCardClick(event: MouseEvent): void {
    // Clicks on the inner controls handle themselves.
    if ((event.target as HTMLElement).closest('.menu-wrap, .order-btns, .collapse-btn')) return;
    this.menuOpen.set(false);
    this.toggleRequested.emit();
  }

  protected onCardKey(event: Event): void {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    this.toggleRequested.emit();
  }

  protected onEdit(): void {
    this.menuOpen.set(false);
    this.editRequested.emit();
  }

  protected onAddSubLabel(): void {
    this.menuOpen.set(false);
    this.addSubLabelRequested.emit();
  }

  protected onArchive(): void {
    this.menuOpen.set(false);
    this.archiveRequested.emit();
  }

  protected onDelete(): void {
    this.menuOpen.set(false);
    this.deleteRequested.emit();
  }
}

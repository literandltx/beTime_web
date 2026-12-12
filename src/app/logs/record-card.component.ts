import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DateTimePickMode, TimerRecord, TimerRecordWithLabel } from '../model';
import { argbToCssHex, formatSecondsClock } from '../home/time-format.util';

export function formatRecordTimestamp(
  startTimestamp: number,
  mode: DateTimePickMode,
  use24Hour = true,
): string {
  if (!startTimestamp || startTimestamp <= 0) return '';
  const date = new Date(startTimestamp);

  if (mode === 'DATE_ONLY') {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  }

  if (mode === 'TIME_ONLY') {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24Hour,
    }).format(date);
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24Hour,
  }).format(date);
}

@Component({
  selector: 'app-record-card',
  standalone: true,
  styles: `
    .record-card {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.9rem 1rem;
      border-radius: 0.875rem;
      border: 1px solid
        var(--mat-sys-outline-variant, color-mix(in srgb, currentColor 14%, transparent));
      background: var(--mat-sys-surface-container-low, transparent);
    }

    .record-info {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-width: 0;
      flex: 1;
    }

    .primary-row {
      display: flex;
      align-items: baseline;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .duration {
      font-size: 1.35rem;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }

    .label-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.9rem;
      opacity: 0.88;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .label-dot {
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .timestamp {
      font-size: 0.75rem;
      opacity: 0.68;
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

    .menu-popover {
      position: absolute;
      right: 0;
      top: calc(100% + 0.25rem);
      z-index: 10;
      min-width: 7.5rem;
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
    <article class="record-card">
      <div class="record-info">
        <div class="primary-row">
          <span class="duration">{{ formattedDuration() }}</span>
          <span class="label-chip">
            <span
              class="label-dot"
              [style.background]="
                item().label ? argbToCssHex(item().label!.color.colorArgb) : 'currentColor'
              "
            ></span>
            <span>{{ item().label?.label?.name ?? 'No label' }}</span>
          </span>
        </div>

        @if (formattedTimestamp(); as ts) {
          <span class="timestamp">{{ ts }}</span>
        }
      </div>

      <div class="menu-wrap">
        <button
          type="button"
          class="icon-btn"
          aria-label="Record actions"
          aria-haspopup="menu"
          [attr.aria-expanded]="menuOpen()"
          (click)="menuOpen.set(!menuOpen())"
        >
          ⋮
        </button>

        @if (menuOpen()) {
          <div class="menu-popover" role="menu">
            <button type="button" class="menu-item" role="menuitem" (click)="onEdit()">Edit</button>
            <button type="button" class="menu-item danger" role="menuitem" (click)="onDelete()">
              Delete
            </button>
          </div>
        }
      </div>
    </article>
  `,
})
export class RecordCardComponent {
  readonly item = input.required<TimerRecordWithLabel>();
  readonly use24Hour = input<boolean>(true);

  readonly editRequested = output<TimerRecord>();
  readonly deleteRequested = output<TimerRecord>();

  protected readonly menuOpen = signal(false);
  protected readonly argbToCssHex = argbToCssHex;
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

  protected readonly formattedDuration = computed(() =>
    formatSecondsClock(this.item().record.value),
  );

  protected readonly formattedTimestamp = computed(() =>
    formatRecordTimestamp(
      this.item().record.startTimestamp,
      this.item().record.dateTimeMode,
      this.use24Hour(),
    ),
  );

  protected onEdit(): void {
    this.menuOpen.set(false);
    this.editRequested.emit(this.item().record);
  }

  protected onDelete(): void {
    this.menuOpen.set(false);
    this.deleteRequested.emit(this.item().record);
  }
}

import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LabelWithColor } from '../../../model';
import { argbToCssHex } from '../../../home/time-format.util';
import { ActivityDataIndex, TimeSpan } from '../../activity.models';
import {
  buildDonutStats,
  buildNoRecordsText,
  epochDayToDate,
  getRangeTitle,
  timeSpanName,
  toEpochDay,
} from '../../activity.utils';
import { DonutChartComponent } from './donut-chart.component';
import { ModalComponent } from '../../modal.component';
import { StatsListComponent } from './stats-list.component';
import { WidgetContainerComponent } from '../../widget-container.component';

const QUICK_SPANS: TimeSpan[] = ['DAY', 'WEEK', 'MONTH', 'ALL_TIME'];

const pad2 = (n: number): string => String(n).padStart(2, '0');
const toInputValue = (epochDay: number): string => {
  const d = epochDayToDate(epochDay);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const fromInputValue = (value: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  return toEpochDay(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
};

@Component({
  selector: 'app-donut-widget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WidgetContainerComponent, ModalComponent, DonutChartComponent, StatsListComponent],
  styles: `
    .widget-col {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.25rem;
    }

    .icon-btn {
      display: grid;
      place-items: center;
      flex: none;
      width: 2.25rem;
      height: 2.25rem;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .icon-btn:hover:not(:disabled) {
      background: color-mix(in srgb, currentColor 10%, transparent);
    }

    .icon-btn:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }

    .icon-btn.on {
      color: var(--mat-sys-primary, #4f46e5);
    }

    .range-btn {
      flex: 1;
      min-width: 0;
      border: 0;
      border-radius: 0.65rem;
      padding: 0.45rem 0.5rem;
      background: transparent;
      color: var(--mat-sys-primary, #4f46e5);
      font: inherit;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .range-btn:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .content {
      flex: 1;
      min-height: 0;
      position: relative;
    }

    .landscape {
      height: 100%;
      display: flex;
      align-items: center;
    }

    .donut-pane {
      flex: 2;
      display: grid;
      place-items: center;
      min-width: 0;
    }

    .stats-pane {
      flex: 1;
      height: 100%;
      min-width: 0;
      display: grid;
      align-items: center;
      padding: 0 0.5rem;
    }

    .portrait {
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
    }

    .donut-area {
      flex: 1;
      min-height: 0;
      width: 100%;
      display: grid;
      place-items: center;
    }

    .stats-area {
      width: 100%;
      padding: 0 0.5rem;
      box-sizing: border-box;
    }

    .empty {
      margin: 0;
      text-align: center;
      font-size: 1rem;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .empty.overlay {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
    }

    .seg {
      display: flex;
      border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
      border-radius: 999px;
      overflow: hidden;
    }

    .seg-btn {
      flex: 1;
      border: 0;
      border-right: 1px solid color-mix(in srgb, currentColor 24%, transparent);
      padding: 0.6rem 0.4rem;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;
    }

    .seg-btn:last-child {
      border-right: 0;
    }

    .seg-btn.selected {
      background: var(--mat-sys-secondary-container, #e0e7ff);
      color: var(--mat-sys-on-secondary-container, #1e1b4b);
      font-weight: 600;
    }

    .custom-btn {
      width: 100%;
      margin-top: 1rem;
      padding: 0.7rem 1rem;
      border-radius: 0.75rem;
      border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.9rem;
      cursor: pointer;
    }

    .custom-btn.selected {
      border: 2px solid var(--mat-sys-primary, #4f46e5);
      background: color-mix(in srgb, var(--mat-sys-primary, #4f46e5) 10%, transparent);
      color: var(--mat-sys-primary, #4f46e5);
      font-weight: 700;
    }

    .date-fields {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.8rem;
    }

    .date-input {
      padding: 0.5rem 0.7rem;
      border-radius: 0.6rem;
      border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 1rem;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .btn {
      border-radius: 0.6rem;
      padding: 0.45rem 0.9rem;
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

    .chip-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
    }

    .choice-chip {
      border-radius: 999px;
      padding: 0.45rem 0.9rem;
      font: inherit;
      font-size: 0.875rem;
      border: 1.5px solid color-mix(in srgb, currentColor 24%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .choice-chip.selected {
      background: var(--mat-sys-primary-container, #e0e7ff);
      color: var(--mat-sys-on-primary-container, #1e1b4b);
      font-weight: 600;
    }
  `,
  template: `
    <app-widget-container
      [isEditing]="isEditing()"
      [canMoveUp]="canMoveUp()"
      [canMoveDown]="canMoveDown()"
      (moveUp)="moveUp.emit()"
      (moveDown)="moveDown.emit()"
    >
      <div class="widget-col">
        <div class="header">
          <button
            type="button"
            class="icon-btn"
            aria-label="Previous period"
            [disabled]="!isPrevEnabled()"
            (click)="shiftOffset(-1)"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>

          @if (hasSubLabels()) {
            <button
              type="button"
              class="icon-btn"
              [class.on]="groupSubLabels()"
              [attr.aria-label]="
                groupSubLabels() ? 'Showing grouped sub-labels' : 'Showing detailed sub-labels'
              "
              [attr.aria-pressed]="groupSubLabels()"
              (click)="groupSubLabels.set(!groupSubLabels())"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                @if (groupSubLabels()) {
                  <path fill="currentColor" d="M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z" />
                } @else {
                  <path fill="currentColor" d="M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5zm0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5zM7 19h14v-2H7v2zm0-6h14v-2H7v2zm0-8v2h14V5H7z" />
                }
              </svg>
            </button>
          }

          <button type="button" class="range-btn" (click)="timeModalOpen.set(true)">
            {{ rangeTitle() }}
          </button>

          <button
            type="button"
            class="icon-btn"
            aria-label="Select labels"
            (click)="labelModalOpen.set(true)"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path
                [attr.fill]="singleLabelColor() ?? 'currentColor'"
                d="M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z"
              />
            </svg>
          </button>

          <button
            type="button"
            class="icon-btn"
            aria-label="Next period"
            [disabled]="!isNextEnabled()"
            (click)="shiftOffset(1)"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
            </svg>
          </button>
        </div>

        <div #content class="content">
          @if (isLandscape()) {
            <div class="landscape">
              <div class="donut-pane">
                <app-donut-chart [entries]="stats()" [size]="donutSize()" />
              </div>
              <div class="stats-pane">
                @if (hasData()) {
                  <app-stats-list [entries]="stats()" layout="column" />
                } @else {
                  <p class="empty">{{ noRecordsText() }}</p>
                }
              </div>
            </div>
          } @else {
            <div class="portrait">
              <div class="donut-area" [style.visibility]="hasData() ? 'visible' : 'hidden'">
                <app-donut-chart [entries]="stats()" [size]="donutSize()" />
              </div>
              <div
                class="stats-area"
                [style.height.px]="statsHeight()"
                [style.visibility]="hasData() ? 'visible' : 'hidden'"
              >
                <app-stats-list [entries]="stats()" layout="row" />
              </div>
              @if (!hasData()) {
                <p class="empty overlay">{{ noRecordsText() }}</p>
              }
            </div>
          }
        </div>
      </div>
    </app-widget-container>

    <app-modal
      title="Select time range"
      [open]="timeModalOpen()"
      (dismissed)="timeModalOpen.set(false)"
    >
      <div class="seg" role="radiogroup" aria-label="Time range">
        @for (span of quickSpans; track span) {
          <button
            type="button"
            class="seg-btn"
            role="radio"
            [class.selected]="selectedTimeSpan() === span"
            [attr.aria-checked]="selectedTimeSpan() === span"
            (click)="selectSpan(span)"
          >
            {{ spanName(span) }}
          </button>
        }
      </div>
      <button
        type="button"
        class="custom-btn"
        [class.selected]="selectedTimeSpan() === 'CUSTOM'"
        (click)="openCustomRange()"
      >
        📅 Custom range
      </button>
    </app-modal>

    <app-modal
      title="Custom range"
      [open]="customModalOpen()"
      (dismissed)="customModalOpen.set(false)"
    >
      <div class="date-fields">
        <label class="field">
          From
          <input
            type="date"
            class="date-input"
            [value]="draftStart()"
            (input)="draftStart.set($any($event.target).value)"
          />
        </label>
        <label class="field">
          To
          <input
            type="date"
            class="date-input"
            [value]="draftEnd()"
            (input)="draftEnd.set($any($event.target).value)"
          />
        </label>
      </div>
      <div class="dialog-actions">
        <button type="button" class="btn" (click)="customModalOpen.set(false)">Cancel</button>
        <button type="button" class="btn primary" [disabled]="!draftStart()" (click)="applyCustomRange()">
          OK
        </button>
      </div>
    </app-modal>

    <app-modal title="Labels" [open]="labelModalOpen()" (dismissed)="labelModalOpen.set(false)">
      <div class="chip-grid">
        @for (item of labels(); track item.label.id ?? item.label.name) {
          <button
            type="button"
            class="choice-chip"
            [class.selected]="isLabelSelected(item)"
            [attr.aria-pressed]="isLabelSelected(item)"
            [style.borderColor]="cssColor(item)"
            (click)="toggleLabel(item)"
          >
            {{ item.label.name }}
          </button>
        }
      </div>
    </app-modal>
  `,
})
export class DonutWidgetComponent {
  readonly labels = input.required<LabelWithColor[]>();
  readonly index = input.required<ActivityDataIndex>();
  readonly isEditing = input<boolean>(false);
  readonly canMoveUp = input<boolean>(true);
  readonly canMoveDown = input<boolean>(true);

  readonly moveUp = output<void>();
  readonly moveDown = output<void>();

  protected readonly quickSpans = QUICK_SPANS;

  protected readonly selectedTimeSpan = signal<TimeSpan>('DAY');
  protected readonly timeOffset = signal(0);
  protected readonly customStartDay = signal<number | null>(null);
  protected readonly customEndDay = signal<number | null>(null);
  protected readonly selectedIds = signal<Set<number> | null>(null);
  protected readonly groupSubLabels = signal(false);

  protected readonly timeModalOpen = signal(false);
  protected readonly customModalOpen = signal(false);
  protected readonly labelModalOpen = signal(false);
  protected readonly draftStart = signal('');
  protected readonly draftEnd = signal('');

  private readonly contentSize = signal({ w: 320, h: 300 });
  private readonly contentEl = viewChild<ElementRef<HTMLElement>>('content');
  private readonly destroyRef = inject(DestroyRef);

  protected readonly hasSubLabels = computed(() =>
    this.labels().some((l) => l.label.parentId !== null),
  );

  protected readonly isPrevEnabled = computed(
    () => this.selectedTimeSpan() !== 'ALL_TIME' && this.selectedTimeSpan() !== 'CUSTOM',
  );
  protected readonly isNextEnabled = computed(() => this.isPrevEnabled() && this.timeOffset() < 0);

  protected readonly rangeTitle = computed(() =>
    getRangeTitle(
      this.selectedTimeSpan(),
      this.timeOffset(),
      this.customStartDay(),
      this.customEndDay(),
    ),
  );

  protected readonly stats = computed(() =>
    buildDonutStats(
      this.index(),
      this.labels(),
      this.selectedTimeSpan(),
      this.timeOffset(),
      this.customStartDay(),
      this.customEndDay(),
      this.selectedIds(),
      this.groupSubLabels(),
    ),
  );

  protected readonly hasData = computed(() => this.stats().some((e) => e.seconds > 0));
  protected readonly noRecordsText = computed(() =>
    buildNoRecordsText(this.selectedTimeSpan(), this.timeOffset()),
  );

  protected readonly singleLabelColor = computed(() => {
    const labels = this.labels();
    const selected = this.selectedIds();
    const single =
      selected === null
        ? labels.length === 1
          ? labels[0]
          : null
        : selected.size === 1
          ? (labels.find((l) => l.label.id === [...selected][0]) ?? null)
          : null;
    return single ? argbToCssHex(single.color.colorArgb) : null;
  });

  // Adaptive layout: wide content gets the side-by-side layout (Android landscape).
  protected readonly isLandscape = computed(() => {
    const { w, h } = this.contentSize();
    return w > h * 1.25;
  });

  protected readonly statsHeight = computed(() => this.contentSize().h * 0.28);

  protected readonly donutSize = computed(() => {
    const { w, h } = this.contentSize();
    const size = this.isLandscape()
      ? Math.min((w * 2) / 3 - 32, h - 8)
      : Math.min(w - 24, h - this.statsHeight() - 12);
    return Math.max(96, Math.floor(size));
  });

  constructor() {
    afterNextRender(() => {
      const el = this.contentEl()?.nativeElement;
      if (!el) return;
      const ro = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) this.contentSize.set({ w: width, h: height });
      });
      ro.observe(el);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  protected spanName(span: TimeSpan): string {
    return timeSpanName(span);
  }

  protected cssColor(item: LabelWithColor): string {
    return argbToCssHex(item.color.colorArgb);
  }

  protected shiftOffset(delta: number): void {
    this.timeOffset.update((o) => o + delta);
  }

  protected selectSpan(span: TimeSpan): void {
    this.selectedTimeSpan.set(span);
    this.timeOffset.set(0);
    this.timeModalOpen.set(false);
  }

  protected openCustomRange(): void {
    const start = this.customStartDay() ?? toEpochDay(new Date());
    const end = this.customEndDay() ?? start;
    this.draftStart.set(toInputValue(start));
    this.draftEnd.set(toInputValue(end));
    this.timeModalOpen.set(false);
    this.customModalOpen.set(true);
  }

  protected applyCustomRange(): void {
    const start = fromInputValue(this.draftStart());
    if (start === null) return;
    const end = fromInputValue(this.draftEnd()) ?? start;

    this.customStartDay.set(Math.min(start, end));
    this.customEndDay.set(Math.max(start, end));
    this.selectedTimeSpan.set('CUSTOM');
    this.timeOffset.set(0);
    this.customModalOpen.set(false);
  }

  protected isLabelSelected(item: LabelWithColor): boolean {
    const selected = this.selectedIds();
    return selected === null || (item.label.id !== undefined && selected.has(item.label.id));
  }

  protected toggleLabel(item: LabelWithColor): void {
    const id = item.label.id;
    if (id === undefined) return;

    const all = this.labels()
      .map((l) => l.label.id)
      .filter((v): v is number => v !== undefined);
    const next = new Set(this.selectedIds() ?? all);
    if (next.has(id)) next.delete(id);
    else next.add(id);

    this.selectedIds.set(next.size === all.length ? null : next);
  }
}

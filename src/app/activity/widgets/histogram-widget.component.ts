import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { argbToCssHex } from '../../home/time-format.util';
import { LabelWithColor } from '../../model';
import { ActivityDataIndex, TimeSpan } from '../activity.models';
import { formatDetailedDuration, getRangeTitle, timeSpanName, toEpochDay } from '../activity.utils';
import { ModalComponent } from '../modal.component';
import { WidgetContainerComponent } from '../widget-container.component';

type HistogramSpan = 'MONTH' | 'YEAR';

const HISTOGRAM_SPANS: HistogramSpan[] = ['MONTH', 'YEAR'];

interface ChartBucket {
  label: string;
  minutes: number;
}

interface PlotPoint {
  xPct: number;
  yPct: number;
  xSvg: number;
  ySvg: number;
  label: string;
  minutes: number;
  showXLabel: boolean;
  align: 'start' | 'middle' | 'end';
}

const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: 'short' });
const MONTH_NAMES = Array.from({ length: 12 }, (_, m) =>
  MONTH_FORMAT.format(new Date(2000, m, 1)),
);

const SVG_WIDTH = 600;
const SVG_HEIGHT = 200;
const PAD_LEFT = 36;
const PAD_RIGHT = 10;
const PAD_TOP = 10;
const PAD_BOTTOM = 8;
const USABLE_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const USABLE_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
const BASELINE_Y = PAD_TOP + USABLE_HEIGHT;

function niceMax(value: number): number {
  if (value <= 30) return 30;
  const rawStep = value / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const niceStep =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return niceStep * magnitude * 4;
}

function buildBucketsFromIndex(
  index: ActivityDataIndex,
  granularity: HistogramSpan,
  periodOffset: number,
  hiddenLabelIds: ReadonlySet<number>,
): ChartBucket[] {
  const now = new Date();

  if (granularity === 'MONTH') {
    const first = new Date(now.getFullYear(), now.getMonth() + periodOffset, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const firstEpochDay = toEpochDay(first);

    return Array.from({ length: daysInMonth }, (_, i) => {
      const bucket = index.byDay.get(firstEpochDay + i);
      let seconds = 0;
      if (bucket) {
        if (hiddenLabelIds.size === 0) {
          seconds = bucket.totalSeconds;
        } else {
          for (const rec of bucket.records) {
            if (rec.labelId === null || !hiddenLabelIds.has(rec.labelId)) {
              seconds += rec.durationSeconds;
            }
          }
        }
      }
      return { label: String(i + 1), minutes: Math.floor(seconds / 60) };
    });
  }

  const targetYear = now.getFullYear() + periodOffset;
  return Array.from({ length: 12 }, (_, m) => {
    const first = new Date(targetYear, m, 1);
    const daysInMonth = new Date(targetYear, m + 1, 0).getDate();
    const firstEpochDay = toEpochDay(first);
    let seconds = 0;

    for (let d = 0; d < daysInMonth; d++) {
      const bucket = index.byDay.get(firstEpochDay + d);
      if (!bucket) continue;
      if (hiddenLabelIds.size === 0) {
        seconds += bucket.totalSeconds;
      } else {
        for (const rec of bucket.records) {
          if (rec.labelId === null || !hiddenLabelIds.has(rec.labelId)) {
            seconds += rec.durationSeconds;
          }
        }
      }
    }

    return { label: MONTH_NAMES[m], minutes: Math.floor(seconds / 60) };
  });
}

@Component({
  selector: 'app-histogram-widget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WidgetContainerComponent, ModalComponent],
  styles: `
    .hist-col {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    .header {
      display: grid;
      grid-template-columns: 2.25rem 1fr auto;
      align-items: center;
      gap: 0.25rem;
    }

    .header-right {
      display: flex;
      align-items: center;
    }

    .icon-btn {
      display: grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .icon-btn:hover {
      background: color-mix(in srgb, currentColor 10%, transparent);
    }

    .range-btn {
      justify-self: center;
      max-width: 100%;
      border: 0;
      border-radius: 0.65rem;
      padding: 0.25rem 0.65rem;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      line-height: 1.25;
      overflow: hidden;
    }

    .range-btn:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .range-title {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--mat-sys-primary, #4f46e5);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .range-sub {
      font-size: 0.75rem;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
      white-space: nowrap;
    }

    .chart-box {
      flex: 1;
      min-height: 0;
      border-radius: 1rem;
      padding: 0.65rem 0.75rem 0.5rem;
      background: color-mix(in srgb, var(--mat-sys-surface-variant, currentColor) 25%, transparent);
      display: grid;
      grid-template-columns: 2rem minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr) auto;
      column-gap: 0.4rem;
      row-gap: 0.25rem;
    }

    .y-axis {
      grid-column: 1;
      grid-row: 1;
      position: relative;
    }

    .y-label {
      position: absolute;
      right: 0.25rem;
      transform: translateY(-50%);
      font-size: 0.7rem;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .plot-area {
      grid-column: 2;
      grid-row: 1;
      position: relative;
      min-height: 0;
    }

    .chart-svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    .grid-line {
      stroke: color-mix(in srgb, var(--mat-sys-outline-variant, gray) 35%, transparent);
      stroke-width: 1;
      stroke-dasharray: 4 4;
    }

    .comparison-line {
      fill: none;
      stroke: color-mix(in srgb, var(--mat-sys-outline, gray) 70%, transparent);
      stroke-width: 1.75;
      stroke-dasharray: 5 4;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }

    .primary-line {
      fill: none;
      stroke: var(--mat-sys-primary, #4f46e5);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }

    .data-dot {
      position: absolute;
      width: 7px;
      height: 7px;
      margin-left: -3.5px;
      margin-top: -3.5px;
      border-radius: 999px;
      background: var(--mat-sys-primary, #4f46e5);
    }

    .x-axis {
      grid-column: 2;
      grid-row: 2;
      position: relative;
      height: 1.1rem;
    }

    .x-label {
      position: absolute;
      top: 0;
      font-size: 0.7rem;
      line-height: 1.1rem;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .x-label.start {
      transform: translateX(0);
    }

    .x-label.middle {
      transform: translateX(-50%);
    }

    .x-label.end {
      transform: translateX(-100%);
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
      <div class="hist-col">
        <div class="header">
          <button
            type="button"
            class="icon-btn"
            aria-label="Previous period"
            (click)="timeOffset.set(timeOffset() - 1)"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>

          <button
            type="button"
            class="range-btn"
            aria-label="Select time range"
            (click)="timeModalOpen.set(true)"
          >
            <span class="range-title">{{ rangeTitle() }}</span>
            <span class="range-sub">Avg: {{ formattedAverage() }}</span>
          </button>

          <div class="header-right">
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
              (click)="timeOffset.set(timeOffset() + 1)"
            >
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path fill="currentColor" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
              </svg>
            </button>
          </div>
        </div>

        <div class="chart-box">
          <div class="y-axis" aria-hidden="true">
            @for (tick of chart().yTicks; track tick.value) {
              <span class="y-label" [style.top.%]="tick.topPct">{{ tick.label }}</span>
            }
          </div>

          <div class="plot-area">
            <svg
              class="chart-svg"
              [attr.viewBox]="'0 0 ' + svgWidth + ' ' + svgHeight"
              preserveAspectRatio="none"
              role="img"
              [attr.aria-label]="'Activity histogram for ' + rangeTitle()"
            >
              <defs>
                <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--mat-sys-primary, #4f46e5)" stop-opacity="0.3" />
                  <stop offset="85%" stop-color="var(--mat-sys-primary, #4f46e5)" stop-opacity="0.02" />
                  <stop offset="100%" stop-color="var(--mat-sys-primary, #4f46e5)" stop-opacity="0" />
                </linearGradient>
              </defs>

              @for (tick of chart().yTicks; track tick.value) {
                <line
                  class="grid-line"
                  vector-effect="non-scaling-stroke"
                  [attr.x1]="padLeft"
                  [attr.y1]="tick.ySvg"
                  [attr.x2]="chart().lastBucketX"
                  [attr.y2]="tick.ySvg"
                />
              }

              @if (showComparison() && chart().comparisonPath) {
                <path class="comparison-line" [attr.d]="chart().comparisonPath" />
              }

              @if (chart().fillPath) {
                <path [attr.d]="chart().fillPath" [attr.fill]="'url(#' + gradientId + ')'" />
              }

              @if (chart().linePath) {
                <path class="primary-line" [attr.d]="chart().linePath" />
              }
            </svg>

            @for (pt of chart().points; track $index) {
              <span
                class="data-dot"
                [style.left.%]="pt.xPct"
                [style.top.%]="pt.yPct"
                [title]="pt.label + ': ' + pt.minutes + 'm'"
              ></span>
            }
          </div>

          <div class="x-axis" aria-hidden="true">
            @for (pt of chart().points; track $index) {
              @if (pt.showXLabel) {
                <span
                  class="x-label"
                  [class.start]="pt.align === 'start'"
                  [class.middle]="pt.align === 'middle'"
                  [class.end]="pt.align === 'end'"
                  [style.left.%]="pt.xPct"
                >
                  {{ pt.label }}
                </span>
              }
            }
          </div>
        </div>
      </div>
    </app-widget-container>

    <app-modal
      title="Select time range"
      [open]="timeModalOpen()"
      (dismissed)="timeModalOpen.set(false)"
    >
      <div class="seg" role="radiogroup" aria-label="Time range">
        @for (span of spans; track span) {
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
export class HistogramWidgetComponent {
  readonly labels = input.required<LabelWithColor[]>();
  readonly index = input.required<ActivityDataIndex>();
  readonly isEditing = input<boolean>(false);
  readonly canMoveUp = input<boolean>(true);
  readonly canMoveDown = input<boolean>(true);
  readonly hardLimitMinutes = input<number | null>(null);
  readonly showComparison = input<boolean>(true);

  readonly moveUp = output<void>();
  readonly moveDown = output<void>();

  protected readonly spans = HISTOGRAM_SPANS;
  protected readonly svgWidth = SVG_WIDTH;
  protected readonly svgHeight = SVG_HEIGHT;
  protected readonly padLeft = PAD_LEFT;
  protected readonly gradientId = `hist-grad-${Math.random().toString(36).slice(2, 9)}`;

  protected readonly selectedTimeSpan = signal<HistogramSpan>('MONTH');
  protected readonly timeOffset = signal(0);
  protected readonly selectedIds = signal<Set<number> | null>(null);
  protected readonly timeModalOpen = signal(false);
  protected readonly labelModalOpen = signal(false);

  protected readonly rangeTitle = computed(() =>
    getRangeTitle(this.selectedTimeSpan() as TimeSpan, this.timeOffset(), null, null),
  );

  private readonly hiddenLabelIds = computed<ReadonlySet<number>>(() => {
    const selected = this.selectedIds();
    if (selected === null) return new Set();
    const hidden = new Set<number>();
    for (const item of this.labels()) {
      const id = item.label.id;
      if (id !== undefined && !selected.has(id)) hidden.add(id);
    }
    return hidden;
  });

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

  private readonly currentBuckets = computed(() =>
    buildBucketsFromIndex(
      this.index(),
      this.selectedTimeSpan(),
      this.timeOffset(),
      this.hiddenLabelIds(),
    ),
  );

  private readonly previousBuckets = computed(() => {
    if (!this.showComparison()) return [];
    return buildBucketsFromIndex(
      this.index(),
      this.selectedTimeSpan(),
      this.timeOffset() - 1,
      this.hiddenLabelIds(),
    );
  });

  protected readonly formattedAverage = computed(() => {
    const active = this.currentBuckets().filter((b) => b.minutes > 0);
    const avgMinutes =
      active.length === 0
        ? 0
        : Math.floor(active.reduce((sum, b) => sum + b.minutes, 0) / active.length);
    return formatDetailedDuration(avgMinutes * 60);
  });

  protected readonly chart = computed(() => {
    const current = this.currentBuckets();
    const previous = this.previousBuckets();
    const dataMax = Math.max(
      30,
      ...current.map((b) => b.minutes),
      ...previous.map((b) => b.minutes),
      this.hardLimitMinutes() ?? 0,
    );
    const maxVal = niceMax(dataMax);

    const denom = Math.max(1, current.length - 1);
    const lastBucketX =
      current.length > 0 ? PAD_LEFT + (USABLE_WIDTH * (current.length - 1)) / denom : PAD_LEFT;

    const stepVal = maxVal / 4;
    const yTicks = [4, 3, 2, 1].map((i) => {
      const value = stepVal * i;
      const ySvg = PAD_TOP + USABLE_HEIGHT - (value / maxVal) * USABLE_HEIGHT;
      return {
        value: i,
        label: String(Math.round(value)),
        ySvg,
        topPct: (ySvg / SVG_HEIGHT) * 100,
      };
    });

    const stepX = current.length > 15 ? 5 : 1;
    const points: PlotPoint[] = current.map((b, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === current.length - 1;
      const xSvg = PAD_LEFT + (USABLE_WIDTH * idx) / denom;
      const ySvg = PAD_TOP + USABLE_HEIGHT - (b.minutes / maxVal) * USABLE_HEIGHT;
      return {
        xSvg,
        ySvg,
        xPct: (xSvg / SVG_WIDTH) * 100,
        yPct: (ySvg / SVG_HEIGHT) * 100,
        label: b.label,
        minutes: b.minutes,
        showXLabel: isFirst || isLast || idx % stepX === 0,
        align: isFirst ? 'start' : isLast ? 'end' : 'middle',
      };
    });

    let linePath = '';
    let fillPath = '';
    if (points.length > 0) {
      const cmds = [`M ${points[0].xSvg} ${points[0].ySvg}`];
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const midX = prev.xSvg + (curr.xSvg - prev.xSvg) / 2;
        cmds.push(`C ${midX} ${prev.ySvg}, ${midX} ${curr.ySvg}, ${curr.xSvg} ${curr.ySvg}`);
      }
      linePath = cmds.join(' ');
      fillPath = `M ${points[0].xSvg} ${BASELINE_Y} L ${points[0].xSvg} ${points[0].ySvg} ${cmds.slice(1).join(' ')} L ${points[points.length - 1].xSvg} ${BASELINE_Y} Z`;
    }

    let comparisonPath = '';
    if (previous.length > 0 && current.length > 0) {
      const prevPts = previous.slice(0, denom + 1).map((b, idx) => ({
        x: PAD_LEFT + (USABLE_WIDTH * idx) / denom,
        y: PAD_TOP + USABLE_HEIGHT - (b.minutes / maxVal) * USABLE_HEIGHT,
      }));
      comparisonPath = prevPts
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
        .join(' ');
    }

    return { yTicks, lastBucketX, points, linePath, fillPath, comparisonPath };
  });

  protected spanName(span: HistogramSpan): string {
    return timeSpanName(span);
  }

  protected cssColor(item: LabelWithColor): string {
    return argbToCssHex(item.color.colorArgb);
  }

  protected selectSpan(span: HistogramSpan): void {
    this.selectedTimeSpan.set(span);
    this.timeOffset.set(0);
    this.timeModalOpen.set(false);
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

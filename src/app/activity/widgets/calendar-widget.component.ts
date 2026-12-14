import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { argbToCssHex } from '../../home/time-format.util';
import { ActivityDataIndex } from '../activity.models';
import { epochDayToDate, getRangeTitle, mondayEpochDay, toEpochDay } from '../activity.utils';
import { WidgetContainerComponent } from '../widget-container.component';

// Port of CalendarWidgetConfig defaults.
const START_HOUR = 0;
const END_HOUR = 24;
const MAJOR_HOUR_STEP = 2;
const TOTAL_HOURS = Math.max(1, END_HOUR - START_HOUR);
const FALLBACK_BLOCK_COLOR = '#9e9e9e';

const ALL_GRID_HOURS = Array.from(
  { length: END_HOUR - START_HOUR - 1 },
  (_, i) => START_HOUR + 1 + i,
);
const MAJOR_HOUR_MARKS = ALL_GRID_HOURS.filter((h) => (h - START_HOUR) % MAJOR_HOUR_STEP === 0);

const DAY_FORMAT = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

interface TimelineBlock {
  key: string;
  top: number; // percent
  height: number; // percent
  color: string;
  label: string;
}

interface DayColumn {
  key: number;
  label: string;
  isToday: boolean;
  blocks: TimelineBlock[];
}

@Component({
  selector: 'app-calendar-widget',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WidgetContainerComponent],
  styles: `
    .cal-col {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .header {
      display: grid;
      grid-template-columns: 2.25rem 1fr 2.25rem;
      align-items: center;
      gap: 0.25rem;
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
      padding: 0.45rem 0.75rem;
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

    .grid {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1.25rem repeat(7, minmax(0, 1fr));
      grid-template-rows: auto minmax(0, 1fr);
      column-gap: 4px;
      row-gap: 6px;
    }

    .day-label {
      grid-row: 1;
      text-align: center;
      font-size: 11px;
      font-weight: 700;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .day-label.today {
      color: var(--mat-sys-primary, #4f46e5);
    }

    .axis {
      grid-row: 2;
      grid-column: 1;
      position: relative;
    }

    .axis-label {
      position: absolute;
      left: 0;
      right: 0;
      transform: translateY(-50%);
      text-align: center;
      font-size: 10px;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .track {
      grid-row: 2;
      position: relative;
      overflow: hidden;
      border-radius: 8px;
      background: color-mix(in srgb, var(--mat-sys-surface-variant, currentColor) 30%, transparent);
    }

    .line {
      position: absolute;
      left: 0;
      right: 0;
      height: 1px;
      background: color-mix(in srgb, var(--mat-sys-outline-variant, gray) 15%, transparent);
    }

    .line.major {
      background: color-mix(in srgb, var(--mat-sys-outline-variant, gray) 40%, transparent);
    }

    .block {
      position: absolute;
      left: 2px;
      right: 2px;
      min-height: 1px;
      border-radius: 4px;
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
      <div class="cal-col">
        <div class="header">
          <button
            type="button"
            class="icon-btn"
            aria-label="Previous week"
            (click)="timeOffset.set(timeOffset() - 1)"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>

          <button
            type="button"
            class="range-btn"
            aria-label="Go to current week"
            (click)="timeOffset.set(0)"
          >
            {{ rangeTitle() }}
          </button>

          <button
            type="button"
            class="icon-btn"
            aria-label="Next week"
            (click)="timeOffset.set(timeOffset() + 1)"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
            </svg>
          </button>
        </div>

        <div class="grid">
          <div class="axis" aria-hidden="true">
            @for (mark of hourMarks; track mark.hour) {
              <span class="axis-label" [style.top.%]="mark.top">{{ mark.text }}</span>
            }
          </div>

          @for (day of columns(); track day.key; let i = $index) {
            <span class="day-label" [class.today]="day.isToday" [style.grid-column]="i + 2">
              {{ day.label }}
            </span>
            <div class="track" [style.grid-column]="i + 2">
              @for (line of gridLines; track line.hour) {
                <div class="line" [class.major]="line.major" [style.top.%]="line.top"></div>
              }
              @for (block of day.blocks; track block.key) {
                <div
                  class="block"
                  [title]="block.label"
                  [style.top.%]="block.top"
                  [style.height.%]="block.height"
                  [style.background]="block.color"
                ></div>
              }
            </div>
          }
        </div>
      </div>
    </app-widget-container>
  `,
})
export class CalendarWidgetComponent {
  readonly index = input.required<ActivityDataIndex>();
  readonly isEditing = input<boolean>(false);
  readonly canMoveUp = input<boolean>(true);
  readonly canMoveDown = input<boolean>(true);

  readonly moveUp = output<void>();
  readonly moveDown = output<void>();

  protected readonly timeOffset = signal(0);

  protected readonly rangeTitle = computed(() =>
    getRangeTitle('WEEK', this.timeOffset(), null, null),
  );

  // Static layout data, computed once.
  protected readonly gridLines = ALL_GRID_HOURS.map((hour) => ({
    hour,
    top: ((hour - START_HOUR) / TOTAL_HOURS) * 100,
    major: MAJOR_HOUR_MARKS.includes(hour),
  }));

  protected readonly hourMarks = MAJOR_HOUR_MARKS.map((hour) => ({
    hour,
    text: String(hour).padStart(2, '0'),
    top: ((hour - START_HOUR) / TOTAL_HOURS) * 100,
  }));

  protected readonly columns = computed<DayColumn[]>(() => {
    const today = toEpochDay(new Date());
    const weekStart = mondayEpochDay(today) + this.timeOffset() * 7;
    const byDay = this.index().byDay;

    return Array.from({ length: 7 }, (_, dayOffset) => {
      const epochDay = weekStart + dayOffset;
      const label = DAY_FORMAT.format(epochDayToDate(epochDay));

      const blocks: TimelineBlock[] = [];
      for (const rec of byDay.get(epochDay)?.records ?? []) {
        if (rec.dateTimeMode === 'DATE_ONLY') continue;

        const endHour = rec.startHourFloat + rec.durationSeconds / 3600;
        const visibleStart = Math.min(END_HOUR, Math.max(START_HOUR, rec.startHourFloat));
        const visibleEnd = Math.min(END_HOUR, Math.max(START_HOUR, endHour));
        const visibleDuration = visibleEnd - visibleStart;
        if (visibleDuration <= 0) continue;

        blocks.push({
          key: `${rec.id ?? 'new'}-${rec.startTimestampMillis}-${blocks.length}`,
          top: ((visibleStart - START_HOUR) / TOTAL_HOURS) * 100,
          height: (visibleDuration / TOTAL_HOURS) * 100,
          color: rec.label ? argbToCssHex(rec.label.color.colorArgb) : FALLBACK_BLOCK_COLOR,
          label: rec.label?.label.name ?? 'No label',
        });
      }

      return { key: epochDay, label, isToday: epochDay === today, blocks };
    });
  });
}

import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { argbToCssHex } from '../../../home/time-format.util';
import { StatEntry } from '../../activity.models';
import { formatDetailedDuration } from '../../activity.utils';

@Component({
  selector: 'app-stats-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 100%;
      overflow-y: auto;
    }

    .list {
      display: flex;
      cursor: pointer;
      outline: none;
    }

    .list:focus-visible {
      outline: 2px solid var(--mat-sys-primary, #4f46e5);
      outline-offset: 2px;
      border-radius: 0.5rem;
    }

    .list.row {
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.25rem 0.75rem;
    }

    .list.column {
      flex-direction: column;
      gap: 0.4rem;
      padding: 0.25rem 0;
    }

    .item {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      min-width: 0;
    }

    .column .item {
      justify-content: space-between;
    }

    .left {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      min-width: 0;
    }

    .sub-arrow {
      opacity: 0.65;
      font-size: 0.85rem;
    }

    .dot {
      width: 0.7rem;
      height: 0.7rem;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.9rem;
    }

    .row .name {
      font-size: 0.8rem;
    }

    .metric {
      white-space: nowrap;
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .row .metric {
      font-size: 0.8rem;
    }
  `,
  template: `
    <div
      class="list"
      [class.row]="layout() === 'row'"
      [class.column]="layout() === 'column'"
      role="button"
      tabindex="0"
      aria-label="Toggle time / percentage"
      (click)="showPercentage.set(!showPercentage())"
      (keydown.enter)="showPercentage.set(!showPercentage())"
    >
      @for (item of rows(); track item.key) {
        <div class="item">
          @if (layout() === 'row') {
            <span class="left">
              @if (item.isSub) {
                <span class="sub-arrow" aria-hidden="true">↳</span>
              }
              <span class="dot" [style.background]="item.color"></span>
              <span class="name">{{ item.name }}: {{ item.metric }}</span>
            </span>
          } @else {
            <span class="left">
              @if (item.isSub) {
                <span class="sub-arrow" aria-hidden="true">↳</span>
              }
              <span class="dot" [style.background]="item.color"></span>
              <span class="name">{{ item.name }}</span>
            </span>
            <span class="metric">{{ item.metric }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class StatsListComponent {
  readonly entries = input.required<StatEntry[]>();
  readonly layout = input<'row' | 'column'>('row');

  protected readonly showPercentage = signal(false);

  protected readonly rows = computed(() => {
    const sorted = this.entries()
      .filter((e) => e.seconds > 0)
      .sort((a, b) => b.seconds - a.seconds);
    const total = sorted.reduce((sum, e) => sum + e.seconds, 0);
    const percent = this.showPercentage();

    return sorted.map((e, i) => ({
      key: e.label?.label.id ?? `none-${i}`,
      name: e.label?.label.name ?? 'No label',
      isSub: e.label?.label.parentId != null,
      color: e.label ? argbToCssHex(e.label.color.colorArgb) : '#9e9e9e',
      metric: this.metric(e.seconds, total, percent),
    }));
  });

  private metric(seconds: number, total: number, showPercentage: boolean): string {
    if (!showPercentage || total <= 0) return formatDetailedDuration(seconds);
    const pct = (seconds / total) * 100;
    return pct >= 0 && pct < 0.1 ? '<0.1%' : `${pct.toFixed(1)}%`;
  }
}

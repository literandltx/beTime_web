import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { argbToCssHex, formatSecondsClock } from '../../../home/time-format.util';
import { StatEntry } from '../../activity.models';

const GAP_DEGREES = 2;

@Component({
  selector: 'app-donut-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-block;
    }

    .donut {
      position: relative;
    }

    svg {
      display: block;
      touch-action: none;
      cursor: grab;
    }

    svg:active {
      cursor: grabbing;
    }

    .track {
      fill: none;
      stroke: color-mix(in srgb, var(--mat-sys-on-surface, currentColor) 15%, transparent);
    }

    .segment {
      fill: none;
    }

    .center {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      font-weight: 300;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
    }
  `,
  template: `
    <div class="donut" [style.width.px]="size()" [style.height.px]="size()">
      <svg
        role="img"
        [attr.aria-label]="'Total ' + totalText()"
        [attr.width]="size()"
        [attr.height]="size()"
        [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
        (pointerdown)="onDown($event)"
        (pointermove)="onMove($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onUp($event)"
      >
        @if (total() === 0) {
          <circle
            class="track"
            [attr.cx]="geometry().c"
            [attr.cy]="geometry().c"
            [attr.r]="geometry().r"
            [attr.stroke-width]="geometry().stroke"
          />
        } @else {
          @for (seg of segments(); track seg.key) {
            <circle
              class="segment"
              [attr.cx]="geometry().c"
              [attr.cy]="geometry().c"
              [attr.r]="geometry().r"
              [attr.stroke]="seg.color"
              [attr.stroke-width]="geometry().stroke"
              [attr.stroke-dasharray]="seg.dash + ' ' + geometry().circ"
              [attr.transform]="'rotate(' + seg.start + ' ' + geometry().c + ' ' + geometry().c + ')'"
            />
          }
        }
      </svg>
      <span class="center" [style.font-size.px]="fontSize()">{{ totalText() }}</span>
    </div>
  `,
})
export class DonutChartComponent {
  readonly entries = input.required<StatEntry[]>();
  readonly size = input.required<number>();

  private readonly rotation = signal(0);
  private lastAngle: number | null = null;

  protected readonly total = computed(() =>
    this.entries().reduce((sum, e) => sum + Math.max(0, e.seconds), 0),
  );
  protected readonly totalText = computed(() => formatSecondsClock(this.total()));
  protected readonly fontSize = computed(() => Math.max(14, this.size() * 0.15));

  protected readonly geometry = computed(() => {
    const size = this.size();
    const stroke = Math.max(12, size * 0.05);
    const r = (size - stroke) / 2;
    return { c: size / 2, r, stroke, circ: 2 * Math.PI * r };
  });

  protected readonly segments = computed(() => {
    const total = this.total();
    const { circ } = this.geometry();
    const active = this.entries()
      .filter((e) => e.seconds > 0)
      .sort((a, b) => b.seconds - a.seconds);

    const gap = active.length > 1 ? GAP_DEGREES : 0;
    const available = 360 - active.length * gap;

    let cursor = -90 + this.rotation();
    return active.map((entry, i) => {
      const sweep = (entry.seconds / total) * available;
      const seg = {
        key: entry.label?.label.id ?? `none-${i}`,
        color: entry.label ? argbToCssHex(entry.label.color.colorArgb) : '#9e9e9e',
        start: cursor,
        dash: (circ * sweep) / 360,
      };
      cursor += sweep + gap;
      return seg;
    });
  });

  protected onDown(event: PointerEvent): void {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    this.lastAngle = this.angleOf(event);
  }

  protected onMove(event: PointerEvent): void {
    if (this.lastAngle === null) return;
    const angle = this.angleOf(event);
    let delta = angle - this.lastAngle;
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
    this.rotation.update((r) => r + delta);
    this.lastAngle = angle;
  }

  protected onUp(event: PointerEvent): void {
    this.lastAngle = null;
    (event.currentTarget as Element).releasePointerCapture?.(event.pointerId);
  }

  private angleOf(event: PointerEvent): number {
    const rect = (event.currentTarget as Element).getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  }
}

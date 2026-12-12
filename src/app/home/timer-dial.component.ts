import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RadialAction } from './home-timer.models';
import { formatSecondsClock } from './time-format.util';
import {
  CLICK_SCALE_ANIMATION_IN_DURATION_MS,
  CLICK_SCALE_ANIMATION_OUT_DURATION_MS,
  CLICK_SCALE_IN_TARGET,
  DOUBLE_CLICK_SCALE_IN_DURATION_MS,
  DOUBLE_CLICK_SCALE_OUT_DURATION_MS,
  DOUBLE_CLICK_SCALE_TARGET,
  DOUBLE_CLICK_TIMEOUT_MS,
  LONG_PRESS_TIMEOUT_MS,
  PAUSE_PULSE_DURATION_MS,
  SWIPE_DOWN_THRESHOLD_PX,
  TIMER_BLUR_RADIUS_PX,
  TIMER_FINISH_SWEEP_DURATION_MS,
  TIMER_ICON_FADE_OUT_DURATION_MS,
  TIMER_ICON_VISIBLE_DURATION_MS,
  TOUCH_SLOP_PX,
} from './timer-constants';
import { calculateTimerMetrics } from './timer-metrics';

const ICON_ADD = 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z';
const ICON_RIGHT = 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z';
const ICON_CLOSE =
  'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
const ICON_LEFT = 'M15.41 16.59 10.83 12l4.58-4.59L14 6l-6 6 6 6z';

interface SectorDef {
  action: RadialAction;
  label: string;
  icon: string;
}

const SECTORS: SectorDef[] = [
  { action: 'TOP', label: '+1 min', icon: ICON_ADD },
  { action: 'RIGHT', label: 'Finish', icon: ICON_RIGHT },
  { action: 'BOTTOM', label: 'Close', icon: ICON_CLOSE },
  { action: 'LEFT', label: 'Reset', icon: ICON_LEFT },
];

type IndicatorState = 'hidden' | 'visible' | 'fading';

@Component({
  selector: 'app-timer-dial',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--blur]': 'blurPx + "px"', '[style.--pulse]': 'pulseMs + "ms"' },
  styles: `
    :host {
      display: block;
      flex: 1;
      width: 100%;
      min-height: 240px;
      min-width: 0;
    }

    .stage {
      position: relative;
      width: 100%;
      height: 100%;
      display: grid;
      place-items: center;
    }

    .timer-box {
      position: relative;
      display: grid;
      place-items: center;
      border-radius: 50%;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      touch-action: none;
      cursor: pointer;
      outline: none;
    }

    .timer-box:focus-visible {
      outline: 2px solid var(--mat-sys-primary, #4f46e5);
      outline-offset: 4px;
    }

    .timer-box.menu-open {
      filter: blur(var(--blur));
    }

    .ring {
      position: absolute;
      inset: 0;
      margin: auto;
      overflow: visible;
      pointer-events: none;
    }

    .track {
      fill: none;
      stroke: color-mix(in srgb, var(--mat-sys-on-surface, currentColor) 8%, transparent);
    }

    .progress {
      fill: none;
      stroke: var(--mat-sys-primary, #4f46e5);
      stroke-linecap: round;
    }

    .dot-active {
      fill: var(--mat-sys-primary, #4f46e5);
    }

    .dot-paused {
      fill: #e91e63;
    }

    .display {
      position: relative;
      z-index: 1;
      pointer-events: none;
    }

    .display.hidden {
      opacity: 0;
    }

    .pulse {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .pulse.paused {
      animation: pause-pulse var(--pulse) linear infinite alternate;
    }

    @keyframes pause-pulse {
      from {
        opacity: 1;
      }
      to {
        opacity: 0.6;
      }
    }

    .time {
      font-weight: 300;
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
      white-space: nowrap;
    }

    .hint {
      margin-top: 0.5rem;
      font-size: 0.75rem;
      color: var(--mat-sys-on-surface-variant, color-mix(in srgb, currentColor 70%, transparent));
    }

    .indicator {
      position: absolute;
      left: 50%;
      top: 50%;
      pointer-events: none;
      color: var(--mat-sys-primary, #4f46e5);
    }

    .indicator.fading {
      opacity: 0;
      transition: opacity var(--fade, 350ms) linear;
    }

    .radial {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
      z-index: 5;
      overflow: visible;
    }

    .sector {
      transition: fill 80ms linear;
    }

    .divider {
      stroke: var(--mat-sys-surface, Canvas);
    }

    .hole {
      fill: var(--mat-sys-surface, Canvas);
    }

    .sector-label {
      font-size: 11px;
      font-family: inherit;
      text-anchor: middle;
    }
  `,
  template: `
    <div class="stage">
      <div
        #box
        class="timer-box"
        role="button"
        tabindex="0"
        [attr.aria-label]="hintLabel()"
        [class.menu-open]="menuVisible()"
        [style.width.px]="metrics().containerSize"
        [style.height.px]="metrics().containerSize"
        (pointerdown)="onPointerDown($event)"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerCancel()"
        (contextmenu)="$event.preventDefault()"
        (keydown.enter)="onKey($event)"
        (keydown.space)="onKey($event)"
      >
        @if (ring(); as r) {
          <svg
            class="ring"
            aria-hidden="true"
            [attr.width]="r.size"
            [attr.height]="r.size"
            [attr.viewBox]="'0 0 ' + r.size + ' ' + r.size"
          >
            <circle
              class="track"
              [attr.cx]="r.c"
              [attr.cy]="r.c"
              [attr.r]="r.radius"
              [attr.stroke-width]="r.sw"
            />
            @if (r.dash > 0.5) {
              <circle
                class="progress"
                [attr.cx]="r.c"
                [attr.cy]="r.c"
                [attr.r]="r.radius"
                [attr.stroke-width]="r.sw"
                [attr.stroke-dasharray]="r.dash + ' ' + r.circ"
                [attr.transform]="'rotate(' + r.rot + ' ' + r.c + ' ' + r.c + ')'"
              />
            }
            @if (showDot()) {
              <circle
                [class.dot-active]="isRunning()"
                [class.dot-paused]="!isRunning()"
                [attr.cx]="r.dotX"
                [attr.cy]="r.dotY"
                [attr.r]="r.sw"
              />
            }
          </svg>
        }

        <div #display class="display" [class.hidden]="menuVisible()">
          <div class="pulse" [class.paused]="isPaused()">
            <span class="time" [style.font-size.px]="fontSize()">{{ formattedTime() }}</span>
            @if (showHints()) {
              <span class="hint">{{ hintLabel() }}</span>
            }
          </div>
        </div>
      </div>

      @if (indicatorState() !== 'hidden') {
        <svg
          class="indicator"
          [class.fading]="indicatorState() === 'fading'"
          [style.--fade]="fadeMs + 'ms'"
          [style.transform]="
            'translate(-50%, calc(-50% + ' + metrics().startIndicatorOffsetY + 'px))'
          "
          width="28"
          height="28"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5-4-4V4h8v3.5l-4 4z"
          />
        </svg>
      }

      @if (menuVisible()) {
        @if (overlay(); as o) {
          <svg
            class="radial"
            role="menu"
            aria-label="Timer quick actions"
            [attr.width]="o.size"
            [attr.height]="o.size"
            [attr.viewBox]="-o.half + ' ' + -o.half + ' ' + o.size + ' ' + o.size"
          >
            @for (s of o.sectors; track s.action) {
              <path
                class="sector"
                [attr.d]="s.path"
                [style.fill]="
                  activeSector() === s.index
                    ? 'var(--mat-sys-primary-container, #e0e7ff)'
                    : 'color-mix(in srgb, var(--mat-sys-surface-variant, #e4e1ec) 80%, transparent)'
                "
              />
            }
            @if (o.dw > 0) {
              @for (s of o.sectors; track s.action) {
                <line
                  class="divider"
                  [attr.x1]="s.line.x1"
                  [attr.y1]="s.line.y1"
                  [attr.x2]="s.line.x2"
                  [attr.y2]="s.line.y2"
                  [attr.stroke-width]="o.dw"
                />
              }
            }
            <circle class="hole" cx="0" cy="0" [attr.r]="o.r" />
            @for (s of o.sectors; track s.action) {
              <g
                [attr.transform]="'translate(' + s.cx + ' ' + s.cy + ')'"
                [style.fill]="
                  activeSector() === s.index
                    ? 'var(--mat-sys-on-primary-container, #1e1b4b)'
                    : 'var(--mat-sys-on-surface-variant, #49454f)'
                "
              >
                <path [attr.d]="s.icon" transform="translate(-12 -20)" />
                <text class="sector-label" x="0" y="16">{{ s.label }}</text>
              </g>
            }
          </svg>
        }
      }
    </div>
  `,
})
export class TimerDialComponent {
  readonly timeLeft = input.required<number>();
  readonly totalSeconds = input.required<number>();
  readonly isRunning = input<boolean>(false);
  readonly showHints = input<boolean>(true);
  readonly showDot = input<boolean>(true);
  readonly startIconEnabled = input<boolean>(true);
  readonly doubleClickEnabled = input<boolean>(true);
  readonly swipeBottomEnabled = input<boolean>(true);

  readonly toggleRequested = output<void>();
  readonly resetRequested = output<void>();
  readonly addMinuteRequested = output<void>();
  readonly finishRequested = output<void>();

  readonly blurPx = TIMER_BLUR_RADIUS_PX;
  readonly pulseMs = PAUSE_PULSE_DURATION_MS;
  protected readonly fadeMs = TIMER_ICON_FADE_OUT_DURATION_MS;

  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly display = viewChild<ElementRef<HTMLElement>>('display');

  // Available space (measured from the host, like BoxWithConstraints).
  private readonly availW = signal(280);
  private readonly availH = signal(280);

  protected readonly metrics = computed(() => calculateTimerMetrics(this.availW(), this.availH()));

  protected readonly menuVisible = signal(false);
  protected readonly activeSector = signal<number | null>(null);
  protected readonly indicatorState = signal<IndicatorState>('hidden');
  protected readonly progress = signal(1);

  protected readonly formattedTime = computed(() => formatSecondsClock(this.timeLeft()));
  protected readonly fontSize = computed(() =>
    Math.min(96, Math.max(40, this.metrics().containerSize * 0.18)),
  );

  private readonly isNotActive = computed(
    () => this.timeLeft() === this.totalSeconds() || this.timeLeft() <= 0,
  );
  protected readonly isPaused = computed(() => !this.isRunning() && !this.isNotActive());

  protected readonly hintLabel = computed(() => {
    if (!this.isRunning() && (this.isNotActive() || this.timeLeft() === 0)) return 'Click to start';
    if (this.isRunning()) return 'Click to pause';
    return 'Click to resume';
  });

  protected readonly ring = computed(() => {
    const { ringSize, ringPadding, ringStrokeWidth: sw } = this.metrics();
    const diameter = ringSize - ringPadding * 2;
    const radius = (diameter - sw) / 2;
    const c = ringSize / 2;
    const circ = 2 * Math.PI * radius;
    const p = this.progress();
    const startAngle = -90 + 360 * (1 - p);
    const rad = (startAngle * Math.PI) / 180;
    const dotR = radius + sw * 0.5;
    return {
      size: ringSize,
      c,
      radius,
      sw,
      circ,
      dash: circ * p,
      rot: startAngle,
      dotX: c + dotR * Math.cos(rad),
      dotY: c + dotR * Math.sin(rad),
    };
  });

  protected readonly overlay = computed(() => {
    const { radialOuterRadius: R, radialInnerRadius: r, radialDividerWidth: dw } = this.metrics();
    const half = R + 8;
    const mid = (R + r) / 2;
    const pt = (radius: number, deg: number) => {
      const a = (deg * Math.PI) / 180;
      return { x: radius * Math.cos(a), y: radius * Math.sin(a) };
    };

    const sectors = SECTORS.map((def, i) => {
      const start = i * 90 - 135; // sector i is centred on i*90 - 90
      const p1 = pt(R, start);
      const p2 = pt(R, start + 90);
      const a = pt(r, start);
      const b = pt(R, start);
      const c = pt(mid, i * 90 - 90);
      return {
        ...def,
        index: i,
        path: `M0 0 L${p1.x} ${p1.y} A${R} ${R} 0 0 1 ${p2.x} ${p2.y} Z`,
        line: { x1: a.x, y1: a.y, x2: b.x, y2: b.y },
        cx: c.x,
        cy: c.y,
      };
    });

    return { half, size: half * 2, R, r, dw, sectors };
  });

  // Gesture state
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;
  private singleTapTimer: ReturnType<typeof setTimeout> | null = null;
  private tapPending = false;
  private downPoint: { x: number; y: number } | null = null;
  private moved = false;

  // Indicator / progress animation state
  private indicatorTimers: ReturnType<typeof setTimeout>[] = [];
  private rafId: number | null = null;

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const ro = new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          this.availW.set(width);
          this.availH.set(height);
        }
      });
      ro.observe(el);
      this.destroyRef.onDestroy(() => ro.disconnect());
    });

    // Port of rememberTimerProgress: snap to the fraction, then drain linearly.
    effect(() => {
      const running = this.isRunning();
      const left = this.timeLeft();
      const total = this.totalSeconds();
      untracked(() => this.syncProgress(running, left, total));
    });

    this.destroyRef.onDestroy(() => {
      this.clearLongPress();
      this.clearSingleTap();
      this.clearIndicatorTimers();
      this.cancelRaf();
    });
  }

  // ---- Pointer handling (port of the pointerInput block) ----

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);

    this.downPoint = { x: event.clientX, y: event.clientY };
    this.moved = false;

    this.clearLongPress();
    this.longPressTimer = setTimeout(() => {
      this.longPressTimer = null;
      // A long press cancels any pending single tap.
      this.clearSingleTap();
      this.menuVisible.set(true);
      this.activeSector.set(null);
    }, LONG_PRESS_TIMEOUT_MS);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.downPoint) return;

    if (
      Math.hypot(event.clientX - this.downPoint.x, event.clientY - this.downPoint.y) > TOUCH_SLOP_PX
    ) {
      this.moved = true;
    }

    if (this.menuVisible()) {
      this.activeSector.set(this.sectorAt(event));
    }
  }

  protected onPointerUp(event: PointerEvent): void {
    const start = this.downPoint;
    this.downPoint = null;
    this.clearLongPress();

    if (this.menuVisible()) {
      const index = this.sectorAt(event);
      this.menuVisible.set(false);
      this.activeSector.set(null);
      if (index !== null) this.runSector(index);
      return;
    }

    if (!start) return;

    if (this.moved) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (this.swipeBottomEnabled() && dy > SWIPE_DOWN_THRESHOLD_PX && dy > Math.abs(dx)) {
        this.clearSingleTap();
        this.animateScale(
          DOUBLE_CLICK_SCALE_TARGET,
          DOUBLE_CLICK_SCALE_IN_DURATION_MS,
          DOUBLE_CLICK_SCALE_OUT_DURATION_MS,
        );
        this.finishRequested.emit();
      }
      return;
    }

    if (!this.doubleClickEnabled()) {
      this.primaryClick();
      return;
    }

    if (this.tapPending) {
      // Second tap inside the window: finish the session.
      this.clearSingleTap();
      this.animateScale(
        DOUBLE_CLICK_SCALE_TARGET,
        DOUBLE_CLICK_SCALE_IN_DURATION_MS,
        DOUBLE_CLICK_SCALE_OUT_DURATION_MS,
      );
      this.finishRequested.emit();
      return;
    }

    this.tapPending = true;
    this.singleTapTimer = setTimeout(() => {
      this.singleTapTimer = null;
      this.tapPending = false;
      this.primaryClick();
    }, DOUBLE_CLICK_TIMEOUT_MS);
  }

  protected onPointerCancel(): void {
    this.clearLongPress();
    this.clearSingleTap();
    this.menuVisible.set(false);
    this.activeSector.set(null);
    this.downPoint = null;
  }

  protected onKey(event: Event): void {
    event.preventDefault();
    this.primaryClick();
  }

  private sectorAt(event: PointerEvent): number | null {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) <= this.metrics().radialDeadzoneRadius) return null;

    let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (angle < 0) angle += 360;
    angle = (angle + 45) % 360;

    const sweep = 360 / SECTORS.length;
    return Math.floor(angle / sweep) % SECTORS.length;
  }

  private runSector(index: number): void {
    switch (SECTORS[index].action) {
      case 'TOP':
        this.addMinuteRequested.emit();
        break;
      case 'RIGHT':
        this.finishRequested.emit();
        break;
      case 'LEFT':
        this.resetRequested.emit();
        break;
      default:
        break; // BOTTOM = close
    }
  }

  private primaryClick(): void {
    this.animateScale(
      CLICK_SCALE_IN_TARGET,
      CLICK_SCALE_ANIMATION_IN_DURATION_MS,
      CLICK_SCALE_ANIMATION_OUT_DURATION_MS,
    );
    this.triggerIndicator();
    this.toggleRequested.emit();
  }

  // ---- Feedback animations ----

  private animateScale(target: number, inMs: number, outMs: number): void {
    const el = this.display()?.nativeElement;
    if (!el) return;
    const total = inMs + outMs;
    el.animate(
      [
        { transform: 'scale(1)', easing: 'cubic-bezier(0.4, 0, 1, 1)' }, // FastOutLinearIn
        { transform: `scale(${target})`, offset: inMs / total, easing: 'linear' },
        { transform: 'scale(1)' },
      ],
      { duration: total },
    );
  }

  private triggerIndicator(): void {
    if (!this.startIconEnabled()) return;
    this.clearIndicatorTimers();
    this.indicatorState.set('visible');
    this.indicatorTimers.push(
      setTimeout(() => this.indicatorState.set('fading'), TIMER_ICON_VISIBLE_DURATION_MS),
      setTimeout(
        () => this.indicatorState.set('hidden'),
        TIMER_ICON_VISIBLE_DURATION_MS + TIMER_ICON_FADE_OUT_DURATION_MS,
      ),
    );
  }

  private syncProgress(running: boolean, left: number, total: number): void {
    this.cancelRaf();
    if (total <= 0) {
      this.progress.set(1);
      return;
    }
    const fraction = Math.min(1, Math.max(0, left / total));

    if (running) {
      this.progress.set(fraction);
      if (left > 0) this.animateProgress(fraction, 0, left * 1000);
    } else if (left <= 0) {
      this.progress.set(0);
      this.animateProgress(0, 1, TIMER_FINISH_SWEEP_DURATION_MS);
    } else {
      this.progress.set(fraction);
    }
  }

  private animateProgress(from: number, to: number, durationMs: number): void {
    const startedAt = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / durationMs);
      this.progress.set(from + (to - from) * t);
      this.rafId = t < 1 ? requestAnimationFrame(step) : null;
    };
    this.rafId = requestAnimationFrame(step);
  }

  private cancelRaf(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private clearLongPress(): void {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  private clearSingleTap(): void {
    if (this.singleTapTimer !== null) {
      clearTimeout(this.singleTapTimer);
      this.singleTapTimer = null;
    }
    this.tapPending = false;
  }

  private clearIndicatorTimers(): void {
    this.indicatorTimers.forEach(clearTimeout);
    this.indicatorTimers = [];
  }
}

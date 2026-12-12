import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-color-wheel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pad">
      <div
        #wheel
        class="wheel"
        (pointerdown)="onDown($event)"
        (pointermove)="onMove($event)"
        (pointerup)="onUp($event)"
        (pointercancel)="onUp($event)"
      >
        <div class="dim" [style.opacity]="1 - brightness()"></div>
        <div
          class="thumb"
          [style.left]="thumbLeft()"
          [style.top]="thumbTop()"
          [style.background]="color()"
        ></div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .pad { padding: 12px; }
    .wheel {
      position: relative;
      width: 100%;
      aspect-ratio: 1;
      border-radius: 50%;
      touch-action: none;
      cursor: crosshair;
      background:
        radial-gradient(circle closest-side, #fff, rgba(255, 255, 255, 0)),
        conic-gradient(from 90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
    }
    .dim {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      background: #000;
      pointer-events: none;
    }
    .thumb {
      position: absolute;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      border: 3px solid #fff;
      box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.25);
      pointer-events: none;
    }
  `],
})
export class ColorWheelComponent {
  readonly hue = input.required<number>();
  readonly saturation = input.required<number>();
  readonly brightness = input.required<number>();
  readonly color = input.required<string>();
  readonly colorChange = output<{ hue: number; saturation: number }>();

  private readonly wheel = viewChild.required<ElementRef<HTMLElement>>('wheel');
  private dragging = false;

  thumbLeft(): string {
    const a = (this.hue() * Math.PI) / 180;
    return `${50 + Math.cos(a) * this.saturation() * 50}%`;
  }

  thumbTop(): string {
    const a = (this.hue() * Math.PI) / 180;
    return `${50 + Math.sin(a) * this.saturation() * 50}%`;
  }

  onDown(e: PointerEvent): void {
    this.dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.update(e);
  }

  onMove(e: PointerEvent): void {
    if (this.dragging) this.update(e);
  }

  onUp(e: PointerEvent): void {
    this.dragging = false;
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  }

  private update(e: PointerEvent): void {
    const rect = this.wheel().nativeElement.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = e.clientX - (rect.left + radius);
    const dy = e.clientY - (rect.top + radius);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    this.colorChange.emit({
      hue: (angle + 360) % 360,
      saturation: Math.min(1, Math.hypot(dx, dy) / radius),
    });
  }
}

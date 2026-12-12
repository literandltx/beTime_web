import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { LabelColor } from '../model';
import { TimerStoreService } from '../model/timer-store.service';
import { ColorWheelComponent } from './color-wheel.component';
import {
  argbToCss,
  argbToRgb,
  hexToRgb,
  hsvToRgb,
  rgbToArgb,
  rgbToHex,
  rgbToHsv,
} from './color.utils';

@Component({
  selector: 'app-color-picker-page',
  standalone: true,
  imports: [ColorWheelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="top">
      <button class="icon-btn" type="button" aria-label="Back" (click)="back()">
        <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>
      </button>
      <h1>Colors</h1>
      <button
        class="icon-btn"
        type="button"
        aria-label="Delete selected color"
        [disabled]="!selectedColor()"
        (click)="deleteSelected()"
      >
        <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z"/></svg>
      </button>
    </header>

    <main class="content">
      <section class="card saved">
        @if (colors().length === 0) {
          <p class="empty">No saved colors yet</p>
        } @else {
          @for (c of colors(); track c.id) {
            <button
              type="button"
              class="swatch"
              [class.selected]="c.id === selectedColorId()"
              [style.background]="css(c.colorArgb)"
              [attr.aria-label]="'Color ' + css(c.colorArgb)"
              (click)="selectColor(c)"
            >
              @if (c.id === selectedColorId()) {
                <svg viewBox="0 0 24 24" width="15" height="15"><path fill="#fff" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>
              }
            </button>
          }
        }
      </section>

      <section class="card hex">
        <input
          type="text"
          maxlength="7"
          spellcheck="false"
          autocomplete="off"
          [value]="hexText()"
          (input)="onHexInput($event)"
        />
        <span class="preview" [style.background]="currentCss()"></span>
      </section>

      <section class="card wheel-card">
        <app-color-wheel
          class="wheel"
          [hue]="hue()"
          [saturation]="saturation()"
          [brightness]="brightness()"
          [color]="currentCss()"
          (colorChange)="onWheelChange($event)"
        />
        <div class="row">
          <span class="label">Brightness</span>
          <span class="muted">{{ brightnessPercent() }}%</span>
        </div>
        <input
          class="slider"
          type="range"
          min="0"
          max="1"
          step="0.01"
          [value]="brightness()"
          (input)="onBrightnessInput($event)"
        />
      </section>
    </main>

    <footer class="bottom">
      <button type="button" class="add" (click)="addColor()">
        <svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2c0-.5-.2-1-.5-1.3a1.5 1.5 0 0 1 1.1-2.5H17a5 5 0 0 0 5-5C22 6 17.5 2 12 2zM6.5 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>
        Add color
      </button>
    </footer>

    @if (snackbar(); as msg) {
      <div class="snackbar" role="status">{{ msg }}</div>
    }
  `,
  styles: [`
    :host {
      --surface: var(--app-surface, #fff);
      --bg: var(--app-background, #f6f6f9);
      --on-surface: var(--app-on-surface, #1b1b1f);
      --muted: var(--app-on-surface-variant, #6b6b76);
      --outline: var(--app-outline-variant, #d9d9e0);
      --primary: var(--app-primary, #4f46e5);
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
      background: var(--bg);
      color: var(--on-surface);
    }
    @media (prefers-color-scheme: dark) {
      :host {
        --surface: var(--app-surface, #1f1f25);
        --bg: var(--app-background, #141418);
        --on-surface: var(--app-on-surface, #e6e6ec);
        --muted: var(--app-on-surface-variant, #a0a0ab);
        --outline: var(--app-outline-variant, #3a3a44);
      }
    }
    .top {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 8px 8px 4px;
      background: var(--surface);
      border-bottom: 1px solid var(--outline);
      position: sticky; top: 0; z-index: 2;
    }
    h1 { flex: 1; margin: 0; font-size: 1.25rem; font-weight: 600; }
    .icon-btn {
      display: grid; place-items: center; width: 44px; height: 44px;
      border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer;
    }
    .icon-btn:disabled { opacity: 0.38; cursor: default; }
    .icon-btn:not(:disabled):hover { background: color-mix(in srgb, currentColor 10%, transparent); }
    .content {
      flex: 1; display: flex; flex-direction: column; gap: 20px;
      padding: 16px; width: 100%; max-width: 560px; margin: 0 auto; box-sizing: border-box;
    }
    .card {
      background: var(--surface); border: 1px solid var(--outline);
      border-radius: 16px; box-sizing: border-box;
    }
    .saved { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; padding: 12px; }
    .empty { margin: 8px; color: var(--muted); font-size: 0.875rem; }
    .swatch {
      display: grid; place-items: center; width: 32px; height: 32px; padding: 0;
      border-radius: 50%; border: 0.5px solid var(--outline); cursor: pointer;
    }
    .swatch.selected { border: 1px solid var(--primary); }
    .hex { display: flex; align-items: center; padding: 4px 12px 4px 4px; }
    .hex input {
      flex: 1; min-width: 0; padding: 14px 12px; border: 0; background: transparent;
      color: inherit; font: inherit; font-family: ui-monospace, monospace; outline: none;
    }
    .preview { width: 32px; height: 32px; border-radius: 10px; border: 1px solid var(--outline); }
    .wheel-card { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .wheel { width: 90%; align-self: center; }
    .row { display: flex; justify-content: space-between; }
    .label { font-size: 0.875rem; font-weight: 500; }
    .muted { font-size: 0.75rem; color: var(--muted); }
    .slider { width: 100%; accent-color: var(--primary); }
    .bottom {
      position: sticky; bottom: 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
      background: var(--surface); display: flex; justify-content: center;
    }
    .add {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      width: 100%; max-width: 560px; height: 52px; border: 0; border-radius: 16px;
      background: var(--primary); color: #fff; font: inherit; font-weight: 500; cursor: pointer;
    }
    .snackbar {
      position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%);
      max-width: calc(100% - 32px); padding: 12px 16px; border-radius: 10px;
      background: #2f2f36; color: #fff; font-size: 0.875rem; z-index: 10;
    }
  `],
})
export class ColorPickerPage {
  private readonly store = inject(TimerStoreService);
  private readonly location = inject(Location);

  readonly colors = toSignal(this.store.labelColors$(), { initialValue: [] as LabelColor[] });

  readonly selectedColorId = signal<number | null>(null);
  readonly hue = signal(220);
  readonly saturation = signal(0.8);
  readonly brightness = signal(0.95);
  readonly hexText = signal('');
  readonly snackbar = signal<string | null>(null);

  private readonly currentRgb = computed(() =>
    hsvToRgb(this.hue(), this.saturation(), this.brightness()),
  );
  readonly currentCss = computed(() => rgbToHex(this.currentRgb()));
  readonly brightnessPercent = computed(() => Math.floor(this.brightness() * 100));
  readonly selectedColor = computed(
    () => this.colors().find((c) => c.id === this.selectedColorId()) ?? null,
  );

  private snackbarTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.setHsv(220, 0.8, 0.95);

    // Keep the selection valid: pick the first color on load and after deletions.
    effect(() => {
      const colors = this.colors();
      const id = untracked(this.selectedColorId);
      if (colors.some((c) => c.id === id)) return;
      untracked(() => {
        const first = colors[0];
        if (first) this.selectColor(first);
        else this.selectedColorId.set(null);
      });
    });
  }

  css(argb: number): string {
    return argbToCss(argb);
  }

  back(): void {
    this.location.back();
  }

  selectColor(color: LabelColor): void {
    this.selectedColorId.set(color.id ?? null);
    const [h, s, v] = rgbToHsv(argbToRgb(color.colorArgb));
    this.setHsv(h, s, v);
  }

  onWheelChange(e: { hue: number; saturation: number }): void {
    this.setHsv(e.hue, e.saturation, this.brightness());
  }

  onBrightnessInput(event: Event): void {
    const v = Number((event.target as HTMLInputElement).value);
    this.setHsv(this.hue(), this.saturation(), v);
  }

  onHexInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value.toUpperCase();
    this.hexText.set(value);
    const rgb = hexToRgb(value);
    if (rgb) {
      const [h, s, v] = rgbToHsv(rgb);
      this.setHsv(h, s, v, false);
    }
  }

  async addColor(): Promise<void> {
    const nextOrderIndex = Math.max(-1, ...this.colors().map((c) => c.orderIndex)) + 1;
    await this.store.addLabelColor({
      colorArgb: rgbToArgb(this.currentRgb()),
      orderIndex: nextOrderIndex,
    });
  }

  async deleteSelected(): Promise<void> {
    const id = this.selectedColor()?.id;
    if (id === undefined) return;
    const deleted = await this.store.deleteLabelColor(id);
    if (!deleted) this.showSnackbar('This color is used by a label and can’t be deleted.');
  }

  private setHsv(h: number, s: number, v: number, updateHex = true): void {
    this.hue.set(h);
    this.saturation.set(s);
    this.brightness.set(v);
    if (updateHex) this.hexText.set(rgbToHex(hsvToRgb(h, s, v)));
  }

  private showSnackbar(message: string): void {
    clearTimeout(this.snackbarTimer);
    this.snackbar.set(message);
    this.snackbarTimer = setTimeout(() => this.snackbar.set(null), 3000);
  }
}

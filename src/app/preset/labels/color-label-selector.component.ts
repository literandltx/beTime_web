import { Component, input, output } from '@angular/core';
import { LabelColor } from '../../model';
import { argbToCssHex } from '../../home/time-format.util';

@Component({
  selector: 'app-color-label-selector',
  standalone: true,
  styles: `
    .color-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
      padding: 0.5rem 0;
    }

    .color-swatch {
      width: 1.65rem;
      height: 1.65rem;
      border-radius: 999px;
      padding: 0;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-size: 0.8rem;
      font-weight: 700;
      border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
    }

    .color-swatch.selected {
      outline: 2px solid var(--mat-sys-primary, #4f46e5);
      outline-offset: 2px;
    }
  `,
  template: `
    <div class="color-grid" role="radiogroup" aria-label="Label color">
      @for (color of colors(); track color.id ?? color.colorArgb) {
        <button
          type="button"
          class="color-swatch"
          [class.selected]="isSelected(color)"
          [style.background]="argbToCssHex(color.colorArgb)"
          [attr.aria-checked]="isSelected(color)"
          role="radio"
          (click)="colorSelected.emit(color)"
        >
          @if (isSelected(color)) {
            <span>✓</span>
          }
        </button>
      }
    </div>
  `,
})
export class ColorLabelSelectorComponent {
  readonly colors = input.required<LabelColor[]>();
  readonly selectedColor = input<LabelColor | null>(null);
  readonly colorSelected = output<LabelColor>();

  protected readonly argbToCssHex = argbToCssHex;

  protected isSelected(color: LabelColor): boolean {
    const current = this.selectedColor();
    if (!current) return false;
    if (color.id !== undefined && current.id !== undefined) {
      return color.id === current.id;
    }
    return color.colorArgb === current.colorArgb;
  }
}

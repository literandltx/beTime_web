import { Component, computed, input } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';

export type SpacingValue = number | string;

export interface DirectionalPadding {
  all?: SpacingValue;
  horizontal?: SpacingValue;
  vertical?: SpacingValue;
  top?: SpacingValue;
  right?: SpacingValue;
  bottom?: SpacingValue;
  left?: SpacingValue;
}

export type DividerPadding = SpacingValue | DirectionalPadding | null | undefined;

function toCssLength(value: SpacingValue | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value.trim();
}

function resolvePadding(padding: DividerPadding): string {
  if (padding == null) return '0';

  if (typeof padding === 'number' || typeof padding === 'string') {
    return toCssLength(padding) ?? '0';
  }

  const base = toCssLength(padding.all) ?? '0';
  const vertical = toCssLength(padding.vertical) ?? base;
  const horizontal = toCssLength(padding.horizontal) ?? base;

  const top = toCssLength(padding.top) ?? vertical;
  const right = toCssLength(padding.right) ?? horizontal;
  const bottom = toCssLength(padding.bottom) ?? vertical;
  const left = toCssLength(padding.left) ?? horizontal;

  return `${top} ${right} ${bottom} ${left}`;
}

@Component({
  selector: 'app-horizontal-divider',
  standalone: true,
  imports: [MatDividerModule],
  styles: `
    :host {
      display: block;
      flex-shrink: 0;
    }
  `,
  template: `
    <mat-divider
      [style.margin]="resolvedMargin()"
      [style.--mat-divider-width]="resolvedThickness()"
      style="--mat-divider-color: var(--mat-sys-outline-variant)"
    />
  `,
})
export class HorizontalDividerComponent {
  readonly padding = input<DividerPadding>('0');
  readonly thickness = input<SpacingValue>('1px');

  protected readonly resolvedMargin = computed(() => resolvePadding(this.padding()));
  protected readonly resolvedThickness = computed(() => toCssLength(this.thickness()) ?? '1px');
}

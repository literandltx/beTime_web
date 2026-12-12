import { Component, effect, input, output, signal } from '@angular/core';
import { LabelColor } from '../model';
import { argbToCssHex } from '../home/time-format.util';
import { ColorLabelSelectorComponent } from './labels_color-label-selector.component';

export interface LabelEditorSubmitPayload {
  name: string;
  color: LabelColor;
  parentId: number | null;
}

@Component({
  selector: 'app-editor-label-card',
  standalone: true,
  imports: [ColorLabelSelectorComponent],
  styles: `
    .editor-label-card {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0.9rem 1rem;
      border-radius: 0.875rem;
      border: 1.5px solid var(--mat-sys-primary, #4f46e5);
      background: var(--mat-sys-surface-container, transparent);
    }

    .editor-label-card.indented {
      margin-left: 1.5rem;
    }

    .top-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .tag-dot {
      width: 0.75rem;
      height: 0.75rem;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .name-input {
      flex: 1;
      min-width: 0;
      padding: 0.5rem 0.7rem;
      border-radius: 0.6rem;
      border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
      background: transparent;
      color: inherit;
      font-size: 1rem;
    }

    .action-btn {
      border-radius: 0.6rem;
      padding: 0.45rem 0.75rem;
      font-size: 0.85rem;
      font-weight: 500;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .action-btn.primary {
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      border-color: transparent;
    }

    .action-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  `,
  template: `
    <div class="editor-label-card" [class.indented]="parentId() !== null">
      <div class="top-row">
        <span
          class="tag-dot"
          [style.background]="argbToCssHex(selectedColor().colorArgb)"
        ></span>

        <input
          type="text"
          class="name-input"
          [placeholder]="placeholder()"
          [value]="nameText()"
          (input)="onNameInput($event)"
          (keydown.enter)="submit()"
          (keydown.escape)="cancelled.emit()"
        />

        <button
          type="button"
          class="action-btn primary"
          [disabled]="!nameText().trim()"
          (click)="submit()"
        >
          Save
        </button>
        <button type="button" class="action-btn" (click)="cancelled.emit()">
          Cancel
        </button>
      </div>

      <app-color-label-selector
        [colors]="colors()"
        [selectedColor]="selectedColor()"
        (colorSelected)="selectedColor.set($event)"
      />
    </div>
  `,
})
export class EditorLabelCardComponent {
  readonly initialName = input<string>('');
  readonly initialColor = input.required<LabelColor>();
  readonly colors = input.required<LabelColor[]>();
  readonly parentId = input<number | null>(null);
  readonly placeholder = input<string>('Label name');

  readonly confirmed = output<LabelEditorSubmitPayload>();
  readonly cancelled = output<void>();

  protected readonly nameText = signal<string>('');
  protected readonly selectedColor = signal<LabelColor>({ colorArgb: 0xff2979ff, orderIndex: 0 });
  protected readonly argbToCssHex = argbToCssHex;

  constructor() {
    effect(() => {
      this.nameText.set(this.initialName());
    });

    effect(() => {
      this.selectedColor.set(this.initialColor());
    });
  }

  protected onNameInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.nameText.set(inputEl.value);
  }

  protected submit(): void {
    const trimmed = this.nameText().trim();
    if (!trimmed) return;
    this.confirmed.emit({
      name: trimmed,
      color: this.selectedColor(),
      parentId: this.parentId(),
    });
  }
}

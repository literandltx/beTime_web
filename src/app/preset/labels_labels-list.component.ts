import { Component, computed, input, output } from '@angular/core';
import { LabelColor, LabelWithColor } from '../model';
import { EditorLabelCardComponent } from './labels_editor-label-card.component';
import { LabelCardComponent } from './labels_label-card.component';
import { LabelsListActions, LabelsListState } from './labels_labels-ui-state';

@Component({
  selector: 'app-labels-list',
  standalone: true,
  imports: [EditorLabelCardComponent, LabelCardComponent],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }

    .labels-list {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      gap: 0.6rem;
      overflow-y: auto;
    }

    .labels-list > * {
      flex-shrink: 0;
    }

    .empty-labels {
      text-align: center;
      padding: 2rem 1rem;
      margin: 0;
      opacity: 0.7;
      font-size: 0.95rem;
    }
  `,
  template: `
    <div class="labels-list">
      @if (state().isAdding && state().addingParentId === null && defaultColor(); as color) {
        <app-editor-label-card
          [initialName]="''"
          [initialColor]="color"
          [colors]="state().colors"
          [parentId]="null"
          placeholder="New label..."
          (confirmed)="actions().onConfirmAdd($event)"
          (cancelled)="actions().onCancelAdd()"
        />
      }

      @for (item of state().list; track item.label.id ?? item.label.name; let idx = $index) {
        @if (state().editingLabelId !== null && state().editingLabelId === item.label.id) {
          <app-editor-label-card
            [initialName]="item.label.name"
            [initialColor]="item.color"
            [colors]="state().colors"
            [parentId]="item.label.parentId"
            (confirmed)="
              actions().onConfirmEdit(
                { ...item.label, name: $event.name, parentId: $event.parentId },
                $event.color
              )
            "
            (cancelled)="actions().onCancelEdit()"
          />
        } @else {
          <app-label-card
            [label]="item"
            [isActive]="item.label.id !== undefined && item.label.id === state().activeLabelId"
            [hasSubLabels]="
              item.label.parentId === null &&
              item.label.id !== undefined &&
              state().parentIdsWithSubLabels.has(item.label.id)
            "
            [isSubLabelsCollapsed]="
              item.label.id !== undefined && state().collapsedParentIds.has(item.label.id)
            "
            (toggleCollapseSubLabels)="
              item.label.id !== undefined && actions().onToggleCollapseSubLabels(item.label.id)
            "
            (addSubLabelRequested)="
              item.label.id !== undefined && actions().onStartAddSubLabel(item.label.id)
            "
            (editRequested)="actions().onStartEdit(item)"
            (deleteRequested)="actions().onDeleteClick(item)"
            (archiveRequested)="actions().onArchiveClick(item)"
            (toggleRequested)="actions().onToggleClick(item)"
            (moveUpRequested)="moveItem(idx, idx - 1)"
            (moveDownRequested)="moveItem(idx, idx + 1)"
          />
        }

        @if (
          state().isAdding &&
            item.label.id !== undefined &&
            state().addingParentId === item.label.id &&
            defaultColor();
          as subColor
        ) {
          <app-editor-label-card
            [initialName]="''"
            [initialColor]="subColor"
            [colors]="state().colors"
            [parentId]="item.label.id"
            placeholder="New sub-label..."
            (confirmed)="actions().onConfirmAdd($event)"
            (cancelled)="actions().onCancelAdd()"
          />
        }
      } @empty {
        @if (!state().isAdding) {
          <p class="empty-labels">No labels yet.</p>
        }
      }
    </div>
  `,
})
export class LabelsListComponent {
  readonly state = input.required<LabelsListState>();
  readonly actions = input.required<LabelsListActions>();
  readonly reorderRequested = output<LabelWithColor[]>();

  protected readonly defaultColor = computed<LabelColor | null>(
    () => this.state().colors[0] ?? null,
  );

  protected moveItem(fromIndex: number, toIndex: number): void {
    const items = [...this.state().list];
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= items.length ||
      toIndex >= items.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const moving = items[fromIndex];
    const target = items[toIndex];
    if (moving.label.parentId !== target.label.parentId) {
      return;
    }

    items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moving);
    this.reorderRequested.emit(items);
  }
}

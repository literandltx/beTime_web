import { Component, computed, input, output, signal } from '@angular/core';
import { Label, LabelColor, LabelWithColor } from '../model';
import { LabelEditorSubmitPayload } from './labels_editor-label-card.component';
import { LabelsListComponent } from './labels_labels-list.component';
import { LabelsListActions, LabelsListState } from './labels_labels-ui-state';

@Component({
  selector: 'app-labels-content',
  standalone: true,
  imports: [LabelsListComponent],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }
  `,
  template: `
    <app-labels-list
      [state]="listState()"
      [actions]="listActions()"
      (reorderRequested)="reorderFinished.emit($event)"
    />
  `,
})
export class LabelsContentComponent {
  readonly labels = input.required<LabelWithColor[]>();
  readonly colors = input.required<LabelColor[]>();
  readonly activeLabelId = input<number | null>(null);
  readonly isAdding = input<boolean>(false);
  readonly addingParentId = input<number | null>(null);
  readonly editingLabelId = input<number | null>(null);

  readonly confirmAdd = output<LabelEditorSubmitPayload>();
  readonly cancelAdd = output<void>();
  readonly startAddSubLabel = output<number>();
  readonly startEdit = output<LabelWithColor>();
  readonly confirmEdit = output<{ label: Label; color: LabelColor }>();
  readonly cancelEdit = output<void>();
  readonly reorderFinished = output<LabelWithColor[]>();
  readonly deleteClick = output<LabelWithColor>();
  readonly archiveClick = output<LabelWithColor>();
  readonly toggleClick = output<LabelWithColor>();

  protected readonly collapsedParentIds = signal<Set<number>>(new Set());

  private readonly activeLabels = computed(() =>
    this.labels().filter((item) => !item.label.isArchived),
  );

  private readonly parentIdsWithSubLabels = computed(() => {
    const ids = new Set<number>();
    for (const item of this.activeLabels()) {
      if (item.label.parentId !== null) {
        ids.add(item.label.parentId);
      }
    }
    return ids;
  });

  private readonly orderedHierarchy = computed(() => {
    const active = this.activeLabels();
    const collapsed = this.collapsedParentIds();

    const roots = active
      .filter((item) => item.label.parentId === null)
      .sort((a, b) => a.label.orderIndex - b.label.orderIndex);

    const subsByParent = new Map<number, LabelWithColor[]>();
    const subs = active
      .filter((item) => item.label.parentId !== null)
      .sort((a, b) => a.label.orderIndex - b.label.orderIndex);

    for (const sub of subs) {
      const parentId = sub.label.parentId!;
      const bucket = subsByParent.get(parentId) ?? [];
      bucket.push(sub);
      subsByParent.set(parentId, bucket);
    }

    const result: LabelWithColor[] = [];
    for (const root of roots) {
      result.push(root);
      if (root.label.id !== undefined && !collapsed.has(root.label.id)) {
        result.push(...(subsByParent.get(root.label.id) ?? []));
      }
    }
    return result;
  });

  protected readonly listState = computed<LabelsListState>(() => ({
    list: this.orderedHierarchy(),
    colors: this.colors(),
    parentIdsWithSubLabels: this.parentIdsWithSubLabels(),
    activeLabelId: this.activeLabelId(),
    isAdding: this.isAdding(),
    addingParentId: this.addingParentId(),
    editingLabelId: this.editingLabelId(),
    collapsedParentIds: this.collapsedParentIds(),
  }));

  protected readonly listActions = computed<LabelsListActions>(() => ({
    onConfirmAdd: (payload) => this.confirmAdd.emit(payload),
    onCancelAdd: () => this.cancelAdd.emit(),
    onStartAddSubLabel: (parentId) => {
      const next = new Set(this.collapsedParentIds());
      next.delete(parentId);
      this.collapsedParentIds.set(next);
      this.startAddSubLabel.emit(parentId);
    },
    onStartEdit: (item) => this.startEdit.emit(item),
    onConfirmEdit: (label, color) => this.confirmEdit.emit({ label, color }),
    onCancelEdit: () => this.cancelEdit.emit(),
    onToggleCollapseSubLabels: (parentId) => {
      const next = new Set(this.collapsedParentIds());
      if (next.has(parentId)) {
        next.delete(parentId);
      } else {
        next.add(parentId);
      }
      this.collapsedParentIds.set(next);
    },
    onReorderFinished: (reordered) => this.reorderFinished.emit(reordered),
    onDeleteClick: (item) => this.deleteClick.emit(item),
    onArchiveClick: (item) => this.archiveClick.emit(item),
    onToggleClick: (item) => this.toggleClick.emit(item),
  }));
}

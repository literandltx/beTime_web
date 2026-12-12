import { Label, LabelColor, LabelWithColor } from '../model';
import { LabelEditorSubmitPayload } from './labels_editor-label-card.component';

export interface LabelsListState {
  list: LabelWithColor[];
  colors: LabelColor[];
  parentIdsWithSubLabels: Set<number>;
  activeLabelId: number | null;
  isAdding: boolean;
  addingParentId: number | null;
  editingLabelId: number | null;
  collapsedParentIds: Set<number>;
}

export interface LabelsListActions {
  onConfirmAdd: (payload: LabelEditorSubmitPayload) => void;
  onCancelAdd: () => void;
  onStartAddSubLabel: (parentId: number) => void;
  onStartEdit: (item: LabelWithColor) => void;
  onConfirmEdit: (updatedLabel: Label, updatedColor: LabelColor) => void;
  onCancelEdit: () => void;
  onToggleCollapseSubLabels: (parentId: number) => void;
  onReorderFinished: (reordered: LabelWithColor[]) => void;
  onDeleteClick: (item: LabelWithColor) => void;
  onArchiveClick: (item: LabelWithColor) => void;
  onToggleClick: (item: LabelWithColor) => void;
}

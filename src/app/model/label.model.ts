import { LabelColor } from './label-color.model';

export interface Label {
  id?: number;
  parentId: number | null;
  name: string;
  colorId: number;
  orderIndex: number;
  isUncertainOnly: boolean;
  isArchived: boolean;
}

export interface LabelWithColor {
  label: Label;
  color: LabelColor;
}


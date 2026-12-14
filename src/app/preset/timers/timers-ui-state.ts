import { TimerOption } from '../../model';

export interface TimersListState {
  timerOptions: TimerOption[];
  activeTimerId: number | null;
  isAdding: boolean;
  isEditing: boolean;
  maxRows: number;
}

export interface TimersListActions {
  onConfirmAdd: (value: number) => void;
  onCancelAdd: () => void;
  onSelectClick: (option: TimerOption) => void;
  onDeleteClick: (option: TimerOption) => void;
}

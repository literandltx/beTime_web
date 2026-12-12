import { Component, computed, input, output } from '@angular/core';
import { TimersListComponent } from './timers_timers-list.component';
import { TimerOption } from '../model';
import { TimersListActions, TimersListState } from './timers_timers-ui-state';

@Component({
  selector: 'app-timers-content',
  standalone: true,
  imports: [TimersListComponent],
  template: `
    <app-timers-list
      [state]="listState()"
      [actions]="listActions()"
    />
  `,
})
export class TimersContentComponent {
  readonly timerOptions = input.required<TimerOption[]>();
  readonly activeTimerId = input<number | null>(null);
  readonly isAdding = input<boolean>(false);
  readonly isEditing = input<boolean>(false);
  readonly maxRows = input<number>(2);

  readonly confirmAdd = output<number>();
  readonly cancelAdd = output<void>();
  readonly selectClick = output<TimerOption>();
  readonly deleteClick = output<TimerOption>();

  protected readonly listState = computed<TimersListState>(() => ({
    timerOptions: this.timerOptions(),
    activeTimerId: this.activeTimerId(),
    isAdding: this.isAdding(),
    isEditing: this.isEditing(),
    maxRows: this.maxRows(),
  }));

  protected readonly listActions = computed<TimersListActions>(() => ({
    onConfirmAdd: (value) => this.confirmAdd.emit(value),
    onCancelAdd: () => this.cancelAdd.emit(),
    onSelectClick: (option) => this.selectClick.emit(option),
    onDeleteClick: (option) => this.deleteClick.emit(option),
  }));
}

import { Component, computed, input } from '@angular/core';
import { EditorTimerCardComponent } from './timers_editor-timer-card.component';
import { TimerCardComponent } from './timers_timer-card.component';
import { TimersListActions, TimersListState } from './timers_timers-ui-state';
import { TimerOption } from '../model';

@Component({
  selector: 'app-timers-list',
  standalone: true,
  imports: [EditorTimerCardComponent, TimerCardComponent],
  styles: `
    .timers-list {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }

    .timers-grid {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.4rem;
    }

    .empty-timers {
      text-align: center;
      padding: 2rem 1rem;
      margin: 0;
      opacity: 0.7;
      font-size: 0.95rem;
    }
  `,
  template: `
    <div class="timers-list">
      @if (state().isAdding) {
        <app-editor-timer-card
          [initialValue]="25"
          placeholder="New timer (minutes)..."
          (confirmed)="actions().onConfirmAdd($event)"
          (cancelled)="actions().onCancelAdd()"
        />
      }

      @if (state().timerOptions.length > 0) {
        <div class="timers-grid">
          @for (option of state().timerOptions; track option.id ?? option.value) {
            <app-timer-card
              [text]="option.value + 'm'"
              [isEditing]="state().isEditing"
              [isActive]="option.id !== undefined && option.id === state().activeTimerId"
              (selectClick)="onSelect(option)"
              (deleteClick)="onDelete(option)"
            />
          }
        </div>
      } @else {
        <p class="empty-timers">No timer presets yet.</p>
      }
    </div>
  `,
})
export class TimersListComponent {
  readonly state = input.required<TimersListState>();
  readonly actions = input.required<TimersListActions>();

  protected readonly visibleOptions = computed(() => this.state().timerOptions);

  protected onSelect(option: TimerOption): void {
    this.actions().onSelectClick(option);
  }

  protected onDelete(option: TimerOption): void {
    this.actions().onDeleteClick(option);
  }
}

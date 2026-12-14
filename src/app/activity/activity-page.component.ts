import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivitySettingsService } from './activity-settings.service';
import { ActivityService } from './activity.service';
import { WidgetType } from './activity.models';
import { CalendarWidgetComponent } from './widgets/calendar-widget.component';
import { DonutWidgetComponent } from './widgets/donut/donut-widget.component';
import { HistogramWidgetComponent } from './widgets/histogram-widget.component';

const IMPLEMENTED_WIDGETS: ReadonlySet<WidgetType> = new Set<WidgetType>([
  'DONUT',
  'CALENDAR',
  'HISTOGRAM',
]);

@Component({
  selector: 'app-activity-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DonutWidgetComponent, CalendarWidgetComponent, HistogramWidgetComponent],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .activity-page {
      max-width: 760px;
      width: 100%;
      flex: 1;
      min-height: 0;
      margin: 0 auto;
      padding: 1.25rem 1rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      overflow: hidden;
      box-sizing: border-box;
    }

    .activity-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-shrink: 0;
    }

    .activity-title {
      margin: 0;
      font-size: 1.35rem;
      font-weight: 600;
    }

    .btn {
      border-radius: 0.65rem;
      padding: 0.45rem 0.8rem;
      font-size: 0.85rem;
      font-weight: 500;
      border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    .btn.primary {
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      border-color: transparent;
    }

    .widgets {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      gap: 0.75rem;
      padding-bottom: 3rem;
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .widgets > * {
      flex-shrink: 0;
    }
  `,
  template: `
    <section class="activity-page">
      <header class="activity-header">
        <h1 class="activity-title">Activity</h1>
        @if (widgets().length > 1) {
          <button
            type="button"
            class="btn"
            [class.primary]="isEditing()"
            [attr.aria-pressed]="isEditing()"
            (click)="isEditing.set(!isEditing())"
          >
            {{ isEditing() ? 'Done' : 'Edit' }}
          </button>
        }
      </header>

      <div class="widgets">
        @for (type of widgets(); track type; let i = $index; let last = $last) {
          @switch (type) {
            @case ('DONUT') {
              <app-donut-widget
                [labels]="activity.labels()"
                [index]="activity.index()"
                [isEditing]="isEditing()"
                [canMoveUp]="i > 0"
                [canMoveDown]="!last"
                (moveUp)="move(i, -1)"
                (moveDown)="move(i, 1)"
              />
            }
            @case ('CALENDAR') {
              <app-calendar-widget
                [index]="activity.index()"
                [isEditing]="isEditing()"
                [canMoveUp]="i > 0"
                [canMoveDown]="!last"
                (moveUp)="move(i, -1)"
                (moveDown)="move(i, 1)"
              />
            }
            @case ('HISTOGRAM') {
              <app-histogram-widget
                [labels]="activity.labels()"
                [index]="activity.index()"
                [isEditing]="isEditing()"
                [canMoveUp]="i > 0"
                [canMoveDown]="!last"
                (moveUp)="move(i, -1)"
                (moveDown)="move(i, 1)"
              />
            }
          }
        }
      </div>
    </section>
  `,
})
export class ActivityPageComponent {
  protected readonly activity = inject(ActivityService);
  private readonly settings = inject(ActivitySettingsService);

  protected readonly isEditing = signal(false);

  protected readonly widgets = computed(() =>
    this.settings.widgetOrder().filter((type) => IMPLEMENTED_WIDGETS.has(type)),
  );

  protected move(index: number, delta: -1 | 1): void {
    const visible = [...this.widgets()];
    const target = index + delta;
    if (target < 0 || target >= visible.length) return;
    [visible[index], visible[target]] = [visible[target], visible[index]];

    const hidden = this.settings.widgetOrder().filter((type) => !IMPLEMENTED_WIDGETS.has(type));
    this.settings.setWidgetOrder([...visible, ...hidden]);
  }
}

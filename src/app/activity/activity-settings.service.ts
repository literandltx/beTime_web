import { Injectable, signal } from '@angular/core';
import { DEFAULT_WIDGET_ORDER, WidgetType } from './activity.models';

const STORAGE_KEY = 'betime.activity.widgetOrder';

@Injectable({ providedIn: 'root' })
export class ActivitySettingsService {
  readonly widgetOrder = signal<WidgetType[]>(this.load());

  setWidgetOrder(order: WidgetType[]): void {
    this.widgetOrder.set(order);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } catch {
    }
  }

  private load(): WidgetType[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((w): w is WidgetType =>
            (DEFAULT_WIDGET_ORDER as unknown[]).includes(w),
          );
          const missing = DEFAULT_WIDGET_ORDER.filter((w) => !valid.includes(w));
          return [...valid, ...missing];
        }
      }
    } catch {
    }
    return [...DEFAULT_WIDGET_ORDER];
  }
}

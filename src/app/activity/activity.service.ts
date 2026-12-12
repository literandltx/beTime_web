import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { LabelWithColor, TimerRecordWithLabel } from '../model';
import { TimerStoreService } from '../model/timer-store.service';
import { buildActivityIndex } from './activity.utils';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly store = inject(TimerStoreService);

  readonly labels = toSignal(this.store.labelsWithColor$(), {
    initialValue: [] as LabelWithColor[],
  });
  readonly records = toSignal(this.store.timerRecordsWithLabel$(), {
    initialValue: [] as TimerRecordWithLabel[],
  });

  readonly index = computed(() => buildActivityIndex(this.records(), this.labels()));
}

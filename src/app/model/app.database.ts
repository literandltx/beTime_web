import { Injectable } from '@angular/core';
import Dexie, { type EntityTable } from 'dexie';
import { ActivePreset, Label, LabelColor, TimerOption, TimerRecord } from '../model';

@Injectable({
  providedIn: 'root',
})
export class AppDatabase extends Dexie {
  labelColors!: EntityTable<LabelColor, 'id'>;
  labels!: EntityTable<Label, 'id'>;
  timerOptions!: EntityTable<TimerOption, 'id'>;
  timerRecords!: EntityTable<TimerRecord, 'id'>;
  activePreset!: EntityTable<ActivePreset, 'id'>;

  constructor() {
    super('BetimeDatabase');

    this.version(1).stores({
      labelColors: '++id, orderIndex',
      labels: '++id, parentId, colorId, orderIndex, isArchived',
      timerOptions: '++id, value',
      timerRecords: '++id, startTimestamp, labelId',
      activePreset: 'id, labelId, timerOptionId',
    });

    this.on('populate', async (tx) => {
      const defaultColors: LabelColor[] = [
        { colorArgb: 0xff4f46e5, orderIndex: 0 },
        { colorArgb: 0xff0ea5e9, orderIndex: 1 },
        { colorArgb: 0xff10b981, orderIndex: 2 },
        { colorArgb: 0xfff59e0b, orderIndex: 3 },
        { colorArgb: 0xfff43f5e, orderIndex: 4 },
      ];
      const colorIds = await tx.table('labelColors').bulkAdd(defaultColors, { allKeys: true });

      const defaultOptions: TimerOption[] = [
        { value: 5 },
        { value: 15 },
        { value: 25 },
        { value: 45 },
        { value: 60 },
      ];
      const optionIds = await tx.table('timerOptions').bulkAdd(defaultOptions, { allKeys: true });

      const firstColorId = Number(colorIds[0] ?? 1);
      const defaultLabelId = await tx.table('labels').add({
        parentId: null,
        name: 'Focus',
        colorId: firstColorId,
        orderIndex: 0,
        isUncertainOnly: false,
        isArchived: false,
      } satisfies Label);

      const defaultOptionId = Number(optionIds[2] ?? optionIds[0] ?? null);

      await tx.table('activePreset').put({
        id: 1,
        labelId: Number(defaultLabelId),
        timerOptionId: defaultOptionId,
      } satisfies ActivePreset);
    });
  }
}

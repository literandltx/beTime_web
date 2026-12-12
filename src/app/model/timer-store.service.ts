import { Injectable, inject } from '@angular/core';
import { liveQuery } from 'dexie';
import { from, Observable } from 'rxjs';
import { AppDatabase } from './app.database';
import {
  ActivePreset,
  ActivePresetWithDetails,
  Label,
  LabelColor,
  LabelWithColor,
  TimerOption,
  TimerRecord,
  TimerRecordWithLabel,
} from '../model';

@Injectable({
  providedIn: 'root',
})
export class TimerStoreService {
  private readonly db = inject(AppDatabase);

  labelsWithColor$(): Observable<LabelWithColor[]> {
    return from(
      liveQuery(async () => {
        const [labels, colors] = await Promise.all([
          this.db.labels.toArray(),
          this.db.labelColors.toArray(),
        ]);

        const colorMap = new Map<number, LabelColor>(
          colors.filter((c) => c.id !== undefined).map((c) => [c.id!, c]),
        );

        return labels
          .map((label) => {
            const color = colorMap.get(label.colorId);
            return color ? { label, color } : null;
          })
          .filter((item): item is LabelWithColor => item !== null);
      }),
    );
  }

  labelColors$(): Observable<LabelColor[]> {
    return from(liveQuery(async () => this.db.labelColors.orderBy('orderIndex').toArray()));
  }

  timerOptions$(): Observable<TimerOption[]> {
    return from(liveQuery(async () => this.db.timerOptions.orderBy('value').toArray()));
  }

  timerRecordsWithLabel$(): Observable<TimerRecordWithLabel[]> {
    return from(
      liveQuery(async () => {
        const [records, labels, colors] = await Promise.all([
          this.db.timerRecords.orderBy('startTimestamp').reverse().toArray(),
          this.db.labels.toArray(),
          this.db.labelColors.toArray(),
        ]);

        const colorMap = new Map<number, LabelColor>(
          colors.filter((c) => c.id !== undefined).map((c) => [c.id!, c]),
        );

        const labelWithColorMap = new Map<number, LabelWithColor>();
        for (const label of labels) {
          if (label.id === undefined) continue;
          const color = colorMap.get(label.colorId);
          if (color) {
            labelWithColorMap.set(label.id, { label, color });
          }
        }

        return records.map((record) => ({
          record,
          label: record.labelId !== null ? (labelWithColorMap.get(record.labelId) ?? null) : null,
        }));
      }),
    );
  }

  activePresetWithDetails$(): Observable<ActivePresetWithDetails | null> {
    return from(
      liveQuery(async () => {
        const preset: ActivePreset | undefined = await this.db.activePreset.get(1);
        if (!preset) return null;

        const [labelWithColor, timerOption] = await Promise.all([
          preset.labelId !== null
            ? this.resolveLabelWithColor(preset.labelId)
            : Promise.resolve(null),
          preset.timerOptionId !== null
            ? this.db.timerOptions.get(preset.timerOptionId).then((t) => t ?? null)
            : Promise.resolve(null),
        ]);

        return {
          activePreset: preset,
          label: labelWithColor,
          timerOption,
        };
      }),
    );
  }

  async setActiveLabelId(labelId: number | null): Promise<void> {
    const existing = await this.db.activePreset.get(1);
    const updated: ActivePreset = {
      id: 1,
      labelId,
      timerOptionId: existing?.timerOptionId ?? null,
    };
    await this.db.activePreset.put(updated);
  }

  async setActiveTimerOptionId(timerOptionId: number | null): Promise<void> {
    const existing = await this.db.activePreset.get(1);
    const updated: ActivePreset = {
      id: 1,
      labelId: existing?.labelId ?? null,
      timerOptionId,
    };
    await this.db.activePreset.put(updated);
  }

  async addLabelColor(color: LabelColor): Promise<number> {
    const { id: _ignored, ...payload } = color;
    const key = await this.db.labelColors.add(payload);
    if (key === undefined) {
      throw new Error('Failed to insert label color: no key returned.');
    }
    return Number(key);
  }

  async deleteLabelColor(id: number): Promise<boolean> {
    return this.db.transaction('rw', [this.db.labelColors, this.db.labels], async () => {
      const used = await this.db.labels.where('colorId').equals(id).count();
      if (used > 0) return false;
      await this.db.labelColors.delete(id);
      return true;
    });
  }

  async addLabel(label: Label): Promise<number> {
    const { id: _ignored, ...payload } = label;
    const key = await this.db.labels.add(payload);
    if (key === undefined) {
      throw new Error('Failed to insert label: no key returned.');
    }
    return Number(key);
  }

  async updateLabel(label: Label): Promise<void> {
    if (label.id === undefined) {
      throw new Error('Cannot update a label without an id.');
    }
    await this.db.labels.put({ ...label, id: label.id });
  }

  async updateLabels(labels: Label[]): Promise<void> {
    const valid = labels.filter((l): l is Label & { id: number } => l.id !== undefined);
    if (valid.length === 0) return;
    await this.db.labels.bulkPut(valid);
  }

  async setLabelArchived(label: Label, archived = true): Promise<void> {
    const labelId = label.id;
    if (labelId === undefined) return;

    await this.db.transaction('rw', [this.db.labels, this.db.activePreset], async () => {
      await this.db.labels.update(labelId, { isArchived: archived });
      if (archived) {
        const preset = await this.db.activePreset.get(1);
        if (preset && preset.labelId === labelId) {
          await this.db.activePreset.put({
            id: 1,
            labelId: null,
            timerOptionId: preset.timerOptionId,
          });
        }
      }
    });
  }

  async addTimerOption(option: TimerOption): Promise<number> {
    const { id: _ignored, ...payload } = option;
    const key = await this.db.timerOptions.add(payload);
    if (key === undefined) {
      throw new Error('Failed to insert timer option: no key returned.');
    }
    return Number(key);
  }

  async deleteTimerOption(id: number): Promise<void> {
    await this.db.transaction('rw', [this.db.timerOptions, this.db.activePreset], async () => {
      await this.db.timerOptions.delete(id);
      const preset = await this.db.activePreset.get(1);
      if (preset?.timerOptionId === id) {
        await this.db.activePreset.put({
          id: 1,
          labelId: preset.labelId,
          timerOptionId: null,
        });
      }
    });
  }

  async addTimerRecord(record: TimerRecord): Promise<number> {
    const { id: _ignored, ...payload } = record;
    const key = await this.db.timerRecords.add(payload);
    if (key === undefined) {
      throw new Error('Failed to insert timer record: no key returned.');
    }
    return Number(key);
  }

  async updateTimerRecord(record: TimerRecord): Promise<void> {
    if (record.id === undefined) {
      throw new Error('Cannot update a timer record without an id.');
    }
    await this.db.timerRecords.put({ ...record, id: record.id });
  }

  async deleteTimerRecord(id: number): Promise<void> {
    await this.db.timerRecords.delete(id);
  }

  async bulkAddLabels(labels: Label[]): Promise<number[]> {
    if (labels.length === 0) return [];
    const cleaned = labels.map(({ id: _ignored, ...rest }) => rest);
    const keys = await this.db.labels.bulkAdd(cleaned, { allKeys: true });
    return keys.map((k) => Number(k));
  }

  async bulkAddTimerRecords(records: TimerRecord[]): Promise<number[]> {
    if (records.length === 0) return [];
    const cleaned = records.map(({ id: _ignored, ...rest }) => rest);
    const keys = await this.db.timerRecords.bulkAdd(cleaned, { allKeys: true });
    return keys.map((k) => Number(k));
  }

  async deleteLabelCascade(labelId: number): Promise<void> {
    await this.db.transaction(
      'rw',
      [this.db.labels, this.db.timerRecords, this.db.activePreset],
      async () => {
        const toDeleteIds = await this.collectDescendantIds(labelId);
        toDeleteIds.push(labelId);

        await this.db.timerRecords.where('labelId').anyOf(toDeleteIds).modify({ labelId: null });

        await this.db.activePreset.where('labelId').anyOf(toDeleteIds).modify({ labelId: null });

        await this.db.labels.bulkDelete(toDeleteIds);
      },
    );
  }

  private async resolveLabelWithColor(labelId: number): Promise<LabelWithColor | null> {
    const label: Label | undefined = await this.db.labels.get(labelId);
    if (!label) return null;
    const color = await this.db.labelColors.get(label.colorId);
    if (!color) return null;
    return { label, color };
  }

  private async collectDescendantIds(parentId: number): Promise<number[]> {
    const children = await this.db.labels.where('parentId').equals(parentId).toArray();
    const ids: number[] = [];
    for (const child of children) {
      if (child.id !== undefined) {
        ids.push(child.id);
        const nested = await this.collectDescendantIds(child.id);
        ids.push(...nested);
      }
    }
    return ids;
  }
}

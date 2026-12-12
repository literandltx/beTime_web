import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DateTimePickMode, LabelWithColor, TimerRecord } from '../model';
import { TimerStoreService } from '../model/timer-store.service';
import { exportLogsToCsv, parseLogsFromCsv } from './logs-csv.util';

@Injectable({
  providedIn: 'root',
})
export class LogsService {
  private readonly store = inject(TimerStoreService);

  readonly allRecords = toSignal(this.store.timerRecordsWithLabel$(), { initialValue: [] });
  readonly allLabels = toSignal(this.store.labelsWithColor$(), { initialValue: [] });
  readonly colors = toSignal(this.store.labelColors$(), { initialValue: [] });

  readonly showFab = signal<boolean>(false);

  readonly activeLabels = computed<LabelWithColor[]>(() =>
    this.allLabels().filter((item) => !item.label.isArchived),
  );

  async addRecord(
    durationSeconds: number,
    startTimestamp: number,
    labelId: number | null,
    dateTimeMode: DateTimePickMode = 'DATE_AND_TIME',
  ): Promise<void> {
    const record: TimerRecord = {
      value: durationSeconds,
      startTimestamp,
      labelId,
      dateTimeMode,
    };
    await this.store.addTimerRecord(record);
  }

  async updateRecord(record: TimerRecord): Promise<void> {
    await this.store.updateTimerRecord(record);
  }

  async deleteRecord(record: TimerRecord): Promise<void> {
    if (record.id === undefined) return;
    await this.store.deleteTimerRecord(record.id);
  }

  exportCsv(): string {
    return exportLogsToCsv(
      this.allLabels(),
      this.colors(),
      this.allRecords().map((r) => r.record),
    );
  }

  async importCsv(csvText: string): Promise<{ importedLabels: number; importedRecords: number }> {
    const parsed = parseLogsFromCsv(csvText);
    const validColorIds = new Set(
      this.colors()
        .map((c) => c.id)
        .filter((id): id is number => id !== undefined),
    );
    const fallbackColorId = this.colors()[0]?.id ?? 1;

    const idMap = new Map<number, number>();

    if (parsed.labels.length > 0) {
      const flat = parsed.labels.map((lbl) => ({
        ...lbl,
        parentId: null,
        colorId: validColorIds.has(lbl.colorId) ? lbl.colorId : fallbackColorId,
      }));
      const newIds = await this.store.bulkAddLabels(flat);

      parsed.labels.forEach((lbl, i) => {
        if (lbl.id !== undefined) idMap.set(lbl.id, newIds[i]);
      });

      const relinked = parsed.labels.flatMap((lbl, i) => {
        if (lbl.parentId === null) return [];
        const newParentId = idMap.get(lbl.parentId);
        if (newParentId === undefined) return [];
        return [{ ...flat[i], id: newIds[i], parentId: newParentId }];
      });
      await this.store.updateLabels(relinked);
    }

    if (parsed.records.length > 0) {
      const existingIds = new Set(
        this.allLabels()
          .map((l) => l.label.id)
          .filter((id): id is number => id !== undefined),
      );
      const hasLabelSection = parsed.labels.length > 0;

      const records = parsed.records.map((r) => {
        if (r.labelId === null) return r;
        const remapped = hasLabelSection
          ? (idMap.get(r.labelId) ?? null)
          : existingIds.has(r.labelId)
            ? r.labelId
            : null;
        return { ...r, labelId: remapped };
      });
      await this.store.bulkAddTimerRecords(records);
    }

    return {
      importedLabels: parsed.labels.length,
      importedRecords: parsed.records.length,
    };
  }
}

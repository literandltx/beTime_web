import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Label, LabelColor, LabelWithColor, TimerOption } from '../model';
import { TimerStoreService } from '../model/timer-store.service';

export interface PresetUiState {
  labelList: LabelWithColor[];
  colorList: LabelColor[];
  timerOptions: TimerOption[];
  activeLabelId: number | null;
  activeTimerId: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class PresetService {
  private readonly store = inject(TimerStoreService);

  private readonly labelsSig = toSignal(this.store.labelsWithColor$(), { initialValue: [] });
  private readonly colorsSig = toSignal(this.store.labelColors$(), { initialValue: [] });
  private readonly timersSig = toSignal(this.store.timerOptions$(), { initialValue: [] });
  private readonly activePresetSig = toSignal(this.store.activePresetWithDetails$(), {
    initialValue: null,
  });

  readonly presetUiState = computed<PresetUiState>(() => {
    const active = this.activePresetSig();
    return {
      labelList: this.labelsSig(),
      colorList: this.colorsSig(),
      timerOptions: this.timersSig(),
      activeLabelId: active?.label?.label.id ?? null,
      activeTimerId: active?.timerOption?.id ?? null,
    };
  });

  async insertLabel(label: Label, color: LabelColor): Promise<void> {
    const siblingCount = this.presetUiState().labelList.filter(
      (item) => item.label.parentId === label.parentId
    ).length;
    const colorId = this.resolveColorId(color);
    await this.store.addLabel({
      ...label,
      colorId,
      orderIndex: siblingCount,
      isArchived: false,
    });
  }

  async insertTimerOption(option: TimerOption): Promise<void> {
    await this.store.addTimerOption(option);
  }

  async updateLabel(label: Label, color: LabelColor): Promise<void> {
    const colorId = this.resolveColorId(color);
    await this.store.updateLabel({
      ...label,
      colorId,
    });
  }

  async deleteLabel(item: LabelWithColor): Promise<void> {
    if (item.label.id === undefined) return;
    await this.store.deleteLabelCascade(item.label.id);
  }

  async deleteTimerOption(option: TimerOption): Promise<void> {
    if (option.id === undefined) return;
    await this.store.deleteTimerOption(option.id);
  }

  async setActiveLabel(item: LabelWithColor): Promise<void> {
    if (item.label.id === undefined) return;
    await this.store.setActiveLabelId(item.label.id);
  }

  async setLabelArchived(item: LabelWithColor): Promise<void> {
    await this.store.setLabelArchived(item.label, true);
  }

  async setActiveTimer(option: TimerOption): Promise<void> {
    if (option.id === undefined) return;
    await this.store.setActiveTimerOptionId(option.id);
  }

  async reorderLabels(reorderedList: LabelWithColor[]): Promise<void> {
    const updated: Label[] = reorderedList.map((item, index) => ({
      ...item.label,
      orderIndex: index,
    }));
    await this.store.updateLabels(updated);
  }

  private resolveColorId(color: LabelColor): number {
    const colors = this.presetUiState().colorList;
    if (color.id !== undefined && colors.some((c) => c.id === color.id)) {
      return color.id;
    }
    const byArgb = colors.find((c) => c.colorArgb === color.colorArgb);
    if (byArgb?.id !== undefined) return byArgb.id;
    return colors[0]?.id ?? color.id ?? 1;
  }
}

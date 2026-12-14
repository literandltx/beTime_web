import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { Label, LabelColor, LabelWithColor, TimerOption } from '../model';
import { PresetService } from './preset.service';
import { TimersHeaderComponent } from './timers_timers-header.component';
import { TimersContentComponent } from './timers_timers-content.component';
import { LabelsHeaderComponent } from './labels_labels-header.component';
import { LabelsContentComponent } from './labels_labels-content.component';
import { HorizontalDividerComponent } from '../comonents/horizontal-divider.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-preset-page',
  standalone: true,
  imports: [
    TimersHeaderComponent,
    TimersContentComponent,
    LabelsHeaderComponent,
    LabelsContentComponent,
    HorizontalDividerComponent,
  ],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .preset-page {
      position: relative;
      max-width: 760px;
      width: 100%;
      flex: 1;
      min-height: 0;
      margin: 0 auto;
      padding: 1.25rem 1rem 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.75rem;
      overflow: hidden;
      box-sizing: border-box;
    }

    .preset-section {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .preset-section:last-of-type {
      flex: 1;
    }

    .undo-banner {
      position: fixed;
      left: 50%;
      bottom: 1.25rem;
      transform: translateX(-50%);
      z-index: 25;
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.6rem 1rem;
      border-radius: 0.75rem;
      background: var(--mat-sys-inverse-surface, #1f2937);
      color: var(--mat-sys-inverse-on-surface, #f9fafb);
      box-shadow: 0 8px 24px color-mix(in srgb, black 30%, transparent);
      font-size: 0.875rem;
    }

    .undo-btn {
      border: 0;
      background: transparent;
      color: var(--mat-sys-inverse-primary, #93c5fd);
      font-weight: 600;
      cursor: pointer;
      padding: 0.2rem 0.4rem;
    }
  `,
  template: `
    <section class="preset-page">
      <div class="preset-section">
        <app-timers-header
          [isEditing]="isEditingTimerOption()"
          (startAddClick)="onStartAddTimer()"
          (editClick)="isEditingTimerOption.set(!isEditingTimerOption())"
        />
<!--        <app-horizontal-divider-->
<!--          [padding]="{ top: -4, bottom: 8, horizontal: 0 }"-->
<!--          thickness="0.0125rem"-->
<!--        />-->
        <app-timers-content
          [timerOptions]="presetService.presetUiState().timerOptions"
          [activeTimerId]="presetService.presetUiState().activeTimerId"
          [isAdding]="isAddingTimerOption()"
          [isEditing]="isEditingTimerOption()"
          (confirmAdd)="onConfirmAddTimer($event)"
          (cancelAdd)="isAddingTimerOption.set(false)"
          (selectClick)="onSelectTimer($event)"
          (deleteClick)="onDeleteTimer($event)"
        />
      </div>

      <div class="preset-section">
        <app-labels-header
          (startAddClick)="onStartAddLabel()"
          (openArchiveClick)="onOpenArchive()"
          (openColorPickerClick)="onOpenColorPicker()"
        />
<!--        <app-horizontal-divider-->
<!--          [padding]="{ top: -4, bottom: 8, horizontal: 0 }"-->
<!--          thickness="0.0125rem"-->
<!--        />-->
        <app-labels-content
          [labels]="displayedLabels()"
          [colors]="presetService.presetUiState().colorList"
          [activeLabelId]="presetService.presetUiState().activeLabelId"
          [isAdding]="isAddingLabel()"
          [addingParentId]="addingParentId()"
          [editingLabelId]="editingLabelId()"
          (confirmAdd)="onConfirmAddLabel($event.name, $event.color, $event.parentId)"
          (cancelAdd)="onCancelAddLabel()"
          (startAddSubLabel)="onStartAddSubLabel($event)"
          (startEdit)="onStartEditLabel($event)"
          (confirmEdit)="onConfirmEditLabel($event.label, $event.color)"
          (cancelEdit)="editingLabelId.set(null)"
          (reorderFinished)="onReorderLabels($event)"
          (deleteClick)="onDeleteLabel($event)"
          (archiveClick)="onArchiveLabel($event)"
          (toggleClick)="onSelectLabel($event)"
        />
      </div>

      @if (pendingDeleteLabel(); as pending) {
        <div class="undo-banner" role="status">
          <span>Label deleted</span>
          <button type="button" class="undo-btn" (click)="undoDeleteLabel()">Undo</button>
        </div>
      }
    </section>
  `,
})
export class PresetPageComponent implements OnDestroy {
  protected readonly presetService = inject(PresetService);
  private readonly router = inject(Router);

  protected readonly isAddingLabel = signal(false);
  protected readonly addingParentId = signal<number | null>(null);
  protected readonly editingLabelId = signal<number | null>(null);
  protected readonly isAddingTimerOption = signal(false);
  protected readonly isEditingTimerOption = signal(false);

  protected readonly pendingDeleteLabel = signal<LabelWithColor | null>(null);
  private deleteTimeoutId: ReturnType<typeof setTimeout> | null = null;

  protected readonly displayedLabels = computed(() => {
    const pendingId = this.pendingDeleteLabel()?.label.id;
    const all = this.presetService.presetUiState().labelList;
    if (pendingId === undefined) return all;
    return all.filter((item) => item.label.id !== pendingId);
  });

  protected onStartAddTimer(): void {
    this.isAddingTimerOption.set(true);
  }

  protected async onConfirmAddTimer(value: number): Promise<void> {
    await this.presetService.insertTimerOption({ value });
    this.isAddingTimerOption.set(false);
  }

  protected async onSelectTimer(option: TimerOption): Promise<void> {
    await this.presetService.setActiveTimer(option);
  }

  protected async onDeleteTimer(option: TimerOption): Promise<void> {
    await this.presetService.deleteTimerOption(option);
  }

  protected onStartAddLabel(): void {
    this.editingLabelId.set(null);
    this.addingParentId.set(null);
    this.isAddingLabel.set(true);
  }

  protected onStartAddSubLabel(parentId: number): void {
    this.editingLabelId.set(null);
    this.addingParentId.set(parentId);
    this.isAddingLabel.set(true);
  }

  protected async onConfirmAddLabel(
    name: string,
    color: LabelColor,
    parentId: number | null,
  ): Promise<void> {
    await this.presetService.insertLabel(
      {
        name,
        colorId: color.id ?? 1,
        parentId,
        orderIndex: 0,
        isUncertainOnly: false,
        isArchived: false,
      },
      color,
    );
    this.isAddingLabel.set(false);
    this.addingParentId.set(null);
  }

  protected onCancelAddLabel(): void {
    this.isAddingLabel.set(false);
    this.addingParentId.set(null);
  }

  protected onStartEditLabel(item: LabelWithColor): void {
    this.isAddingLabel.set(false);
    this.addingParentId.set(null);
    this.editingLabelId.set(item.label.id ?? null);
  }

  protected async onConfirmEditLabel(label: Label, color: LabelColor): Promise<void> {
    await this.presetService.updateLabel(label, color);
    this.editingLabelId.set(null);
  }

  protected async onReorderLabels(reordered: LabelWithColor[]): Promise<void> {
    await this.presetService.reorderLabels(reordered);
  }

  protected async onSelectLabel(item: LabelWithColor): Promise<void> {
    await this.presetService.setActiveLabel(item);
  }

  protected async onArchiveLabel(item: LabelWithColor): Promise<void> {
    await this.presetService.setLabelArchived(item);
  }

  protected onDeleteLabel(item: LabelWithColor): void {
    void this.flushPendingDelete();
    this.pendingDeleteLabel.set(item);
    this.deleteTimeoutId = setTimeout(() => {
      void this.flushPendingDelete();
    }, 4000);
  }

  protected undoDeleteLabel(): void {
    this.clearDeleteTimer();
    this.pendingDeleteLabel.set(null);
  }

  protected onOpenArchive(): void {
    void this.router.navigate(['/archive']);
  }

  protected onOpenColorPicker(): void {
    void this.router.navigate(['/colors']);
  }

  private clearDeleteTimer(): void {
    if (this.deleteTimeoutId !== null) {
      clearTimeout(this.deleteTimeoutId);
      this.deleteTimeoutId = null;
    }
  }

  private async flushPendingDelete(): Promise<void> {
    this.clearDeleteTimer();
    const current = this.pendingDeleteLabel();
    if (!current) return;
    this.pendingDeleteLabel.set(null);
    await this.presetService.deleteLabel(current);
  }

  ngOnDestroy(): void {
    void this.flushPendingDelete();
  }
}

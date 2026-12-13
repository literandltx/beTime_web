import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TimerRecord } from '../model';
import { LogsService } from './logs.service';
import { RecordCardComponent } from './record-card.component';
import { HorizontalDividerComponent } from '../comonents/horizontal-divider.component'
import {
  RecordEditorCardComponent,
  RecordEditorSubmitPayload,
} from './record-editor-card.component';

@Component({
  selector: 'app-logs-page',
  standalone: true,
  imports: [RecordCardComponent, RecordEditorCardComponent, HorizontalDividerComponent],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    .logs-page {
      position: relative;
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

    .logs-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-shrink: 0;
    }

    .logs-title {
      padding-left: 1rem;
      margin: 0;
      font-size: 1.35rem;
      font-weight: 600;
    }

    .header-actions {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.5rem;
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

    .dropdown-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 0.3rem);
      z-index: 15;
      min-width: 9.5rem;
      display: flex;
      flex-direction: column;
      padding: 0.25rem;
      border-radius: 0.65rem;
      border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
      background: var(--mat-sys-surface-container-high, Canvas);
      box-shadow: 0 8px 20px color-mix(in srgb, black 18%, transparent);
    }

    .dropdown-item {
      border: 0;
      background: transparent;
      color: inherit;
      text-align: left;
      padding: 0.5rem 0.7rem;
      border-radius: 0.45rem;
      font-size: 0.85rem;
      cursor: pointer;
    }

    .dropdown-item:hover {
      background: color-mix(in srgb, currentColor 8%, transparent);
    }

    .records-list {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      gap: 0.6rem;
      padding-bottom: 4.5rem;
      overflow-y: auto;
    }

    .records-list > * {
      flex-shrink: 0;
    }

    .empty-state {
      text-align: center;
      padding: 2.5rem 1rem;
      opacity: 0.7;
      font-size: 0.95rem;
    }

    .fab {
      position: fixed;
      right: 1.5rem;
      bottom: 1.5rem;
      z-index: 12;
      width: 3.25rem;
      height: 3.25rem;
      border-radius: 999px;
      border: 0;
      font-size: 1.5rem;
      line-height: 1;
      cursor: pointer;
      background: var(--mat-sys-primary, #4f46e5);
      color: var(--mat-sys-on-primary, #ffffff);
      box-shadow: 0 6px 18px color-mix(in srgb, black 24%, transparent);
    }

    .fab.raised {
      bottom: 5rem;
    }

    .undo-banner.stacked {
      bottom: 4.5rem;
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
    <section class="logs-page">
      <header class="logs-header">
        <h1 class="logs-title">History</h1>

        <div #headerActions class="header-actions">
          @if (!logsService.showFab()) {
            <button type="button" class="btn primary" (click)="startAdd()">+ Add</button>
          }

          <button
            type="button"
            class="btn"
            aria-label="More log options"
            aria-haspopup="menu"
            [attr.aria-expanded]="menuOpen()"
            (click)="menuOpen.set(!menuOpen())"
          >
            ⋮
          </button>

          @if (menuOpen()) {
            <div class="dropdown-menu" role="menu">
              <button type="button" class="dropdown-item" role="menuitem" (click)="onExportCsv()">
                Export CSV
              </button>
              <button type="button" class="dropdown-item" role="menuitem" (click)="triggerImport()">
                Import CSV
              </button>
            </div>
          }

          <input
            #csvFileInput
            type="file"
            accept=".csv,text/csv"
            style="display: none"
            (change)="onFileSelected($event)"
          />
        </div>
      </header>

      <app-horizontal-divider
        [padding]="{ top: -4, bottom: -4, horizontal: 0 }"
        thickness="0.0125rem"
      />

      <div class="records-list">
        @if (isAdding()) {
          <app-record-editor-card
            [initialValueSeconds]="0"
            [initialStartTimestamp]="newRecordTimestamp()"
            [initialLabelId]="null"
            [labels]="logsService.activeLabels()"
            (confirmed)="onConfirmAdd($event)"
            (cancelled)="isAdding.set(false)"
          />
        }

        @for (item of displayedRecords(); track item.record.id ?? item.record.startTimestamp) {
          @if (editingRecordId() !== null && editingRecordId() === item.record.id) {
            <app-record-editor-card
              [initialValueSeconds]="item.record.value"
              [initialStartTimestamp]="item.record.startTimestamp"
              [initialLabelId]="item.record.labelId"
              [initialDateTimeMode]="item.record.dateTimeMode"
              [labels]="logsService.activeLabels()"
              (confirmed)="onConfirmEdit(item.record, $event)"
              (cancelled)="editingRecordId.set(null)"
            />
          } @else {
            <app-record-card
              [item]="item"
              (editRequested)="startEdit($event)"
              (deleteRequested)="queueDelete($event)"
            />
          }
        } @empty {
          @if (!isAdding()) {
            <p class="empty-state">No recorded sessions yet.</p>
          }
        }
      </div>

      @if (logsService.showFab()) {
        <button
          type="button"
          class="fab"
          [class.raised]="pendingDelete() !== null"
          aria-label="Add record"
          (click)="startAdd()"
        >
          +
        </button>
      }

      @if (pendingDelete(); as pending) {
        <div class="undo-banner" role="status">
          <span>Record deleted</span>
          <button type="button" class="undo-btn" (click)="undoDelete()">Undo</button>
        </div>
      }

      @if (statusMessage(); as message) {
        <div class="undo-banner stacked" role="status">
          <span>{{ message }}</span>
        </div>
      }
    </section>
  `,
})
export class LogsPageComponent implements OnDestroy {
  protected readonly logsService = inject(LogsService);
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('csvFileInput');
  private readonly headerActions = viewChild<ElementRef<HTMLElement>>('headerActions');

  protected readonly isAdding = signal(false);
  protected readonly newRecordTimestamp = signal(0);
  protected readonly editingRecordId = signal<number | null>(null);
  protected readonly menuOpen = signal(false);
  protected readonly pendingDelete = signal<TimerRecord | null>(null);
  protected readonly statusMessage = signal<string | null>(null);

  private deleteTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private statusTimeoutId: ReturnType<typeof setTimeout> | null = null;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const area = this.headerActions()?.nativeElement;
    if (this.menuOpen() && area && !area.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.menuOpen.set(false);
  }

  protected readonly displayedRecords = computed(() => {
    const pendingId = this.pendingDelete()?.id;
    const list = this.logsService.allRecords();
    if (pendingId === undefined) return list;
    return list.filter((item) => item.record.id !== pendingId);
  });

  protected startAdd(): void {
    this.menuOpen.set(false);
    this.editingRecordId.set(null);
    this.newRecordTimestamp.set(Date.now());
    this.isAdding.set(true);
  }

  protected startEdit(record: TimerRecord): void {
    this.menuOpen.set(false);
    this.isAdding.set(false);
    this.editingRecordId.set(record.id ?? null);
  }

  protected async onConfirmAdd(payload: RecordEditorSubmitPayload): Promise<void> {
    await this.logsService.addRecord(
      payload.durationSeconds,
      payload.startTimestamp,
      payload.labelId,
      payload.dateTimeMode,
    );
    this.isAdding.set(false);
  }

  protected async onConfirmEdit(
    original: TimerRecord,
    payload: RecordEditorSubmitPayload,
  ): Promise<void> {
    await this.logsService.updateRecord({
      ...original,
      value: payload.durationSeconds,
      startTimestamp: payload.startTimestamp,
      labelId: payload.labelId,
      dateTimeMode: payload.dateTimeMode,
    });
    this.editingRecordId.set(null);
  }

  protected queueDelete(record: TimerRecord): void {
    void this.flushPendingDelete();
    this.pendingDelete.set(record);

    this.deleteTimeoutId = setTimeout(() => {
      void this.flushPendingDelete();
    }, 4000);
  }

  protected undoDelete(): void {
    this.clearDeleteTimer();
    this.pendingDelete.set(null);
  }

  protected onExportCsv(): void {
    this.menuOpen.set(false);
    const csv = this.logsService.exportCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const link = document.createElement('a');
    link.href = url;
    link.download = `betime_export_${stamp}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  protected triggerImport(): void {
    this.menuOpen.set(false);
    this.fileInput()?.nativeElement.click();
  }

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { importedLabels, importedRecords } = await this.logsService.importCsv(text);
      this.showStatus(`Imported ${importedLabels} labels, ${importedRecords} records`);
    } catch {
      this.showStatus('Import failed. Check that the file is a valid CSV export.');
    } finally {
      input.value = '';
    }
  }

  private showStatus(message: string): void {
    if (this.statusTimeoutId !== null) clearTimeout(this.statusTimeoutId);
    this.statusMessage.set(message);
    this.statusTimeoutId = setTimeout(() => {
      this.statusMessage.set(null);
      this.statusTimeoutId = null;
    }, 4000);
  }

  private clearDeleteTimer(): void {
    if (this.deleteTimeoutId !== null) {
      clearTimeout(this.deleteTimeoutId);
      this.deleteTimeoutId = null;
    }
  }

  private async flushPendingDelete(): Promise<void> {
    this.clearDeleteTimer();
    const current = this.pendingDelete();
    if (!current) return;
    this.pendingDelete.set(null);
    await this.logsService.deleteRecord(current);
  }

  ngOnDestroy(): void {
    if (this.statusTimeoutId !== null) clearTimeout(this.statusTimeoutId);
    void this.flushPendingDelete();
  }
}

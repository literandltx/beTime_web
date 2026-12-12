import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Label, LabelWithColor } from '../model';
import { TimerStoreService } from '../model/timer-store.service';
import { argbToCss } from '../colorpicker/color.utils';

interface ArchiveListItem {
  item: LabelWithColor;
  isArchivedItem: boolean;
  parentName: string | null;
}

@Component({
  selector: 'app-label-archive-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="top">
      <button class="icon-btn" type="button" aria-label="Back" (click)="back()">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path fill="currentColor" d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
        </svg>
      </button>
      <h1>Archive</h1>
    </header>

    <main class="content">
      @for (entry of items(); track entry.item.label.id + (entry.isArchivedItem ? '-a' : '-c')) {
        <div
          class="card"
          [class.archived]="entry.isArchivedItem"
          [class.sub]="entry.item.label.parentId !== null"
        >
          @if (entry.item.label.parentId !== null) {
            <svg class="sub-icon" viewBox="0 0 24 24" width="20" height="20">
              <path
                fill="currentColor"
                d="m19 15-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9z"
              />
            </svg>
          }
          <span
            class="dot"
            [style.background]="css(entry.item.color.colorArgb)"
            [style.opacity]="entry.isArchivedItem ? 0.65 : 1"
          ></span>

          <div class="text">
            <span class="name">{{ entry.item.label.name }}</span>
            @if (entry.isArchivedItem && entry.parentName) {
              <span class="parent">{{ entry.parentName }}</span>
            }
          </div>

          @if (entry.isArchivedItem) {
            <span class="badge">
              <svg viewBox="0 0 24 24" width="13" height="13">
                <path
                  fill="currentColor"
                  d="M20.5 3 22 5v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5l1.5-2zM12 17.5 17.5 12H14V9h-4v3H6.5zM5.1 5l-.1.1V7h14V5.1L18.9 5z"
                />
              </svg>
              Archived
            </span>
            <button type="button" class="unarchive" (click)="unarchive(entry.item.label)">
              Unarchive
            </button>
          }
        </div>
      } @empty {
        <p class="empty">No items</p>
      }
    </main>
  `,
  styles: [
    `
      :host {
        --surface: var(--app-surface, #fff);
        --surface-low: var(--app-surface-container-lowest, #fafafc);
        --bg: var(--app-background, #f6f6f9);
        --on-surface: var(--app-on-surface, #1b1b1f);
        --muted: var(--app-on-surface-variant, #6b6b76);
        --outline: var(--app-outline-variant, #d9d9e0);
        --primary: var(--app-primary, #4f46e5);
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        overflow: hidden;
        background: var(--bg);
        color: var(--on-surface);
      }
      @media (prefers-color-scheme: dark) {
        :host {
          --surface: var(--app-surface, #1f1f25);
          --surface-low: var(--app-surface-container-lowest, #19191e);
          --bg: var(--app-background, #141418);
          --on-surface: var(--app-on-surface, #e6e6ec);
          --muted: var(--app-on-surface-variant, #a0a0ab);
          --outline: var(--app-outline-variant, #3a3a44);
        }
      }
      .top {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 8px 8px 4px;
        background: var(--surface);
        border-bottom: 1px solid var(--outline);
        flex-shrink: 0;
        z-index: 2;
      }
      h1 {
        flex: 1;
        margin: 0;
        font-size: 1.25rem;
        font-weight: 600;
      }
      .icon-btn {
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: inherit;
        cursor: pointer;
      }
      .icon-btn:hover {
        background: color-mix(in srgb, currentColor 10%, transparent);
      }
      .content {
        display: flex;
        flex-direction: column;
        align-items: center;
        flex: 1;
        min-height: 0;
        gap: 8px;
        width: 100%;
        padding: 12px 12px 24px;
        overflow-y: auto;
        box-sizing: border-box;
      }
      .content > * {
        width: 100%;
        max-width: 560px;
        flex-shrink: 0;
      }
      .card {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 14px 16px;
        border-radius: 16px;
        box-sizing: border-box;
        background: var(--surface);
        border: 1px solid var(--outline);
      }
      .card.sub {
        width: calc(100% - 24px);
        max-width: calc(560px - 24px);
        margin-left: 24px;
        padding-top: 10px;
        padding-bottom: 10px;
      }
      .card.archived {
        background: var(--surface-low);
        color: var(--muted);
        border: 1px dashed var(--outline);
      }
      .sub-icon {
        color: var(--muted);
        opacity: 0.7;
        flex: none;
        margin-right: -4px;
      }
      .dot {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        flex: none;
      }
      .text {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }
      .name {
        font-size: 1rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sub .name {
        font-size: 0.9rem;
      }
      .parent {
        font-size: 0.7rem;
        color: var(--muted);
        opacity: 0.8;
      }
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        border-radius: 6px;
        font-size: 0.7rem;
        background: color-mix(in srgb, currentColor 10%, transparent);
      }
      .unarchive {
        border: 1px solid var(--outline);
        background: transparent;
        color: var(--primary);
        border-radius: 8px;
        padding: 6px 10px;
        font: inherit;
        font-size: 0.8rem;
        font-weight: 500;
        cursor: pointer;
      }
      .unarchive:hover {
        background: color-mix(in srgb, var(--primary) 10%, transparent);
      }
      .empty {
        text-align: center;
        color: var(--muted);
        padding: 24px 0;
        margin: 0;
      }
    `,
  ],
})
export class LabelArchivePage {
  private readonly store = inject(TimerStoreService);
  private readonly location = inject(Location);

  private readonly labels = toSignal(this.store.labelsWithColor$(), {
    initialValue: [] as LabelWithColor[],
  });

  readonly items = computed<ArchiveListItem[]>(() => {
    const labels = this.labels();
    const byId = new Map(labels.map((l) => [l.label.id, l]));
    const byOrder = (a: LabelWithColor, b: LabelWithColor) =>
      a.label.orderIndex - b.label.orderIndex;

    const roots = labels.filter((l) => l.label.parentId === null).sort(byOrder);
    const subs = labels.filter((l) => l.label.parentId !== null).sort(byOrder);
    const rootIds = new Set(roots.map((r) => r.label.id));

    const result: ArchiveListItem[] = [];

    for (const root of roots) {
      const archivedSubs = subs.filter(
        (s) => s.label.parentId === root.label.id && s.label.isArchived,
      );
      if (root.label.isArchived || archivedSubs.length > 0) {
        result.push({ item: root, isArchivedItem: root.label.isArchived, parentName: null });
      }
      for (const sub of archivedSubs) {
        result.push({
          item: sub,
          isArchivedItem: true,
          parentName: byId.get(sub.label.parentId!)?.label.name ?? null,
        });
      }
    }

    for (const orphan of subs.filter(
      (s) => s.label.isArchived && !rootIds.has(s.label.parentId!),
    )) {
      result.push({
        item: orphan,
        isArchivedItem: true,
        parentName: byId.get(orphan.label.parentId!)?.label.name ?? null,
      });
    }

    return result;
  });

  css(argb: number): string {
    return argbToCss(argb);
  }

  back(): void {
    this.location.back();
  }

  async unarchive(label: Label): Promise<void> {
    await this.store.setLabelArchived(label, false);
  }
}


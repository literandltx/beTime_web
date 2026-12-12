import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface HeaderLink {
  path: string;
  label: string;
  exact?: boolean;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="top" [class.has-nav]="links().length > 0">
      <div class="start">
        @if (showBack()) {
          <button class="icon-btn" type="button" aria-label="Back" (click)="backClick.emit()">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path fill="currentColor" d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
            </svg>
          </button>
        }
        <h1 [class.no-back]="!showBack()">{{ title() }}</h1>
      </div>

      @if (links().length > 0) {
        <nav aria-label="Main">
          @for (link of links(); track link.path) {
            <a
              [routerLink]="link.path === '' ? '/' : '/' + link.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: link.exact ?? false }"
              ariaCurrentWhenActive="page"
              >{{ link.label }}</a
            >
          }
        </nav>
      }

      <div class="actions"><ng-content /></div>
    </header>
  `,
  styles: [
    `
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 20;
        --surface: var(--mat-sys-surface, Canvas);
        --on-surface: var(--mat-sys-on-surface, CanvasText);
        --muted: var(
          --mat-sys-on-surface-variant,
          color-mix(in srgb, currentColor 70%, transparent)
        );
        --outline: var(
          --mat-sys-outline-variant,
          color-mix(in srgb, currentColor 18%, transparent)
        );
        --primary-container: var(--mat-sys-primary-container, #e0e7ff);
        --on-primary-container: var(--mat-sys-on-primary-container, #1e1b4b);
        --primary: var(--mat-sys-primary, #4f46e5);
        color: var(--on-surface);
      }

      .top {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: calc(8px + env(safe-area-inset-top, 0px)) 8px 8px 4px;
        background: var(--surface);
        border-bottom: 1px solid var(--outline);
      }

      .top.has-nav {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
      }

      .start {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 0;
      }

      h1 {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      h1.no-back {
        padding-left: 12px;
      }

      nav {
        display: flex;
        justify-content: center;
        gap: 4px;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }

      nav a {
        padding: 0.45rem 0.9rem;
        border-radius: 0.65rem;
        color: var(--muted);
        text-decoration: none;
        font-size: 0.85rem;
        font-weight: 500;
        white-space: nowrap;
      }

      nav a:hover {
        background: color-mix(in srgb, currentColor 8%, transparent);
      }

      nav a:focus-visible {
        outline: 2px solid var(--primary);
        outline-offset: 2px;
      }

      nav a.active {
        color: var(--on-primary-container);
        background: var(--primary-container);
      }

      .actions {
        display: flex;
        align-items: center;
        justify-self: end;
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

      @media (max-width: 480px) {
        .has-nav h1 {
          display: none;
        }
      }
    `,
  ],
})
export class AppHeaderComponent {
  readonly title = input.required<string>();
  readonly showBack = input(false);
  readonly links = input<HeaderLink[]>([]);
  readonly backClick = output<void>();
}

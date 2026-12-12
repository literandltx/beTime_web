import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AppHeaderComponent, HeaderLink } from './comonents/header/header.component';

@Component({
  imports: [RouterOutlet, AppHeaderComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);

  protected readonly navLinks: HeaderLink[] = [
    { path: 'preset', label: 'Preset' },
    { path: '', label: 'Home', exact: true },
    { path: 'activity', label: 'Activity' },
    { path: 'logs', label: 'Logs' },
  ];

  protected readonly showHeader = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(() => {
        let route = this.router.routerState.snapshot.root;
        while (route.firstChild) route = route.firstChild;
        return !route.data['hideShellHeader'];
      }),
    ),
    { initialValue: true },
  );
}

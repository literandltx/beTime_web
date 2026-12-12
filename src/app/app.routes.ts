import { Routes } from '@angular/router';
import { FocusDeskComponent } from './home/focus-desk.component';
import { LogsPageComponent } from './logs/logs-page.component';
import { PresetPageComponent } from './preset/preset-page.component';
import { ColorPickerPage } from './colorpicker/color-picker.page';
import { LabelArchivePage } from './labelarchive/label-archive.page';
import { ActivityPageComponent } from './activity/activity-page.component';

export const routes: Routes = [
  {
    path: '',
    component: FocusDeskComponent,
    data: { noScroll: true },
  },
  {
    path: 'logs',
    component: LogsPageComponent,
  },
  {
    path: 'preset',
    component: PresetPageComponent,
  },
  {
    path: 'activity',
    component: ActivityPageComponent,
  },
  {
    path: 'archive',
    component: LabelArchivePage,
  },
  {
    path: 'colors',
    component: ColorPickerPage,
  },
  {
    path: '**',
    redirectTo: '',
  },
];

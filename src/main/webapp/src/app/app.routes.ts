import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Home } from './features/home/home';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      { path: '', pathMatch: 'full', component: Home },
    ]
  },
  { path: '**', redirectTo: '' }
];

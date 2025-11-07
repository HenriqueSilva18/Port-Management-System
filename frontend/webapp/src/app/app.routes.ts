import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Home } from './features/home/home';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      { path: '', pathMatch: 'full', component: Home },

      {
        path: 'vessel-types',
        loadComponent: () =>
          import('./features/vessel-types/vessel-types-menu')
            .then(m => m.VesselTypesMenu),
        children: [
          {
            path: 'search',
            loadComponent: () =>
              import('./features/vessel-types/search/vessel-types-search')
                .then(m => m.VesselTypesSearch)
          },
          {
            path: 'create',
            loadComponent: () =>
              import('./features/vessel-types/create/vessel-types-create')
                .then(m => m.VesselTypesCreate)
          },
          {
            path: 'update',
            loadComponent: () =>
              import('./features/vessel-types/update/vessel-types-update')
                .then(m => m.VesselTypesUpdate)
          }
        ]
      },
      {
        path: 'docks',
        loadComponent: () =>
          import('./features/docks/docks-menu') // Assumindo que este é o caminho
            .then(m => m.DocksMenu),
        children: [
          {
            path: 'search',
            loadComponent: () =>
              import('./features/docks/search/docks-search')
                .then(m => m.DocksSearch)
          },
          {
            path: 'create',
            loadComponent: () =>
              import('./features/docks/create/docks-create')
                .then(m => m.DocksCreate)
          },
          {
            path: 'update',
            loadComponent: () =>
              import('./features/docks/update/docks-update')
                .then(m => m.DocksUpdate)
          }
        ]
      }
    ]
  },

  { path: '**', redirectTo: '' }
];

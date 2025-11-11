import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Home } from './features/home/home';
import { canActivateRole } from './core/auth.guard';
import { AutoLoginAllRoutesGuard } from 'angular-auth-oidc-client';
import { AccessDeniedComponent } from './features/access-denied/access-denied.component';
import { PortSceneComponent } from './features/visualization3d/port-scene/port-scene';


export const routes: Routes = [
  {
    path: '',
    component: Layout,
    canActivate: [AutoLoginAllRoutesGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: Home,
        canActivate: [canActivateRole],
        data: {
          roles: [
            'ADMIN',
            'PORT_AUTHORITY_OFFICER',
            'LOGISTICS_OPERATOR',
            'SHIPPING_AGENT_REPRESENTATIVE',
            'TESTER'
          ]
        }
      },

      {
        path: 'access-denied',
        component: AccessDeniedComponent
      },

      // --- VESSEL TYPES ---
      {
        path: 'vessel-types',
        loadComponent: () =>
          import('./features/vessel-types/vessel-types-menu')
            .then(m => m.VesselTypesMenu),
        canActivate: [canActivateRole],
        data: { roles: ['PORT_AUTHORITY_OFFICER', 'TESTER'] },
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

      // --- DOCKS ---
      {
        path: 'docks',
        loadComponent: () =>
          import('./features/docks/docks-menu')
            .then(m => m.DocksMenu),
        canActivate: [canActivateRole],
        data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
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
      },

      // --- NOTIFICATIONS ---
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notifications-menu')
            .then(m => m.NotificationsMenu),
        canActivate: [canActivateRole],
        data: { roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
        children: [
          {
            path: 'create',
            loadComponent: () =>
              import('./features/notifications/create/notification-create')
                .then(m => m.NotificationCreate),
            canActivate: [canActivateRole],
            data: { roles: ['SHIPPING_AGENT_REPRESENTATIVE'] }
          },
        ]
      },
      {
        path: 'visualization',
        component: PortSceneComponent
      }
    ]
  },

  { path: '**', redirectTo: '' }
];

import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { Home } from './features/home/home';
import { canActivateRole } from './core/auth.guard';
import { AutoLoginAllRoutesGuard } from 'angular-auth-oidc-client';
import { AccessDeniedComponent } from './features/access-denied/access-denied.component';
import { PortSceneComponent } from './features/visualization3d/port-scene/port-scene';


// Application routes configuration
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
						'PORT_OPERATIONS_SUPERVISOR',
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
				data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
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

			// --- ORGANIZATIONS ---
			{
				path: 'organizations',
				loadComponent: () =>
					import('./features/organizations/manage-organizations.component')
						.then(m => m.ManageOrganizationsComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			},

			// --- STORAGE AREAS ---
			{
				path: 'storage-areas',
				loadComponent: () =>
					import('./features/storage-areas/storage-areas-menu')
						.then(m => m.StorageAreasMenu),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			},

			// --- QUALIFICATIONS ---
			{
				path: 'qualifications',
				loadComponent: () =>
					import('./features/qualifications/qualifications-menu')
						.then(m => m.QualificationsMenu),
				canActivate: [canActivateRole],
				data: { roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] }
			},

			// --- RESOURCES ---
			{
				path: 'resources',
				loadComponent: () =>
					import('./features/resources/resources-menu')
						.then(m => m.ResourcesMenu),
				canActivate: [canActivateRole],
				data: { roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] }
			},

			// --- STAFF ---
			{
				path: 'staff',
				loadComponent: () =>
					import('./features/staff/manage-staff.component')
						.then(m => m.ManageStaffComponent),
				canActivate: [canActivateRole],
				data: { roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] }
			},

			// --- VESSELS ---
			{
				path: 'vessels',
				loadComponent: () =>
					import('./features/vessels/manage-vessels.component')
						.then(m => m.ManageVesselsComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			},

			// --- NOTIFICATIONS ---
			{
				path: 'notifications',
				loadComponent: () =>
					import('./features/notifications/notifications-menu')
						.then(m => m.NotificationsMenu),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				children: [
					{
						path: 'create',
						loadComponent: () =>
							import('./features/notifications/create/notification-create')
								.then(m => m.NotificationCreate),
						canActivate: [canActivateRole],
						data: { roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'ADMIN'] }
					},
					{
						path: 'search',
						loadComponent: () =>
							import('./features/notifications/search/notifications-search')
								.then(m => m.NotificationsSearch),
						canActivate: [canActivateRole],
						data: { roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'ADMIN'] }
					},
					{
						path: 'review',
						loadComponent: () =>
							import('./features/notifications/review/notifications-review')
								.then(m => m.NotificationsReview),
						canActivate: [canActivateRole],
						data: { roles: ['PORT_AUTHORITY_OFFICER', 'ADMIN'] }
					}
				]
			},

			// --- INCIDENT TYPES (US 4.1.12) ---
			{
				path: 'incident-types',
				loadComponent: () =>
					import('./features/incident-types/manage-incident-types.component')
						.then(m => m.ManageIncidentTypesComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			},

			// --- TASK CATEGORIES (US 4.1.14) ---
			{
				path: 'task-categories',
				loadComponent: () =>
					import('./features/task-categories/manage-task-categories.component')
						.then(m => m.ManageTaskCategoriesComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'PORT_OPERATIONS_SUPERVISOR', 'TESTER'] }
			},

			// --- COMPLEMENTARY TASKS (US 4.1.15) ---
			{
				path: 'complementary-tasks',
				loadComponent: () =>
					import('./features/complementary-tasks/manage-complementary-tasks.component')
						.then(m => m.ManageComplementaryTasksComponent),
				canActivate: [canActivateRole],
				data: { roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] }
			},

			// --- INCIDENTS (US 4.1.13) ---
			{
				path: 'incidents',
				loadComponent: () =>
					import('./features/incidents/incidents-list.component')
						.then(m => m.IncidentsListComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			},

			// --- OPERATION PLANS (US 4.1.2) ---
			{
				path: 'operation-plans',
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'LOGISTICS_OPERATOR', 'TESTER'] },
				children: [
					{
						path: '',
						loadComponent: () =>
							import('./features/operation-plans/operation-plans-list.component')
								.then(m => m.OperationPlansListComponent)
					},
					{
						path: 'missing',
						loadComponent: () =>
							import('./features/operation-plans/missing/operation-plans-missing.component')
								.then(m => m.OperationPlansMissingComponent)
					}
				]
			},

			// --- SCHEDULING ---
			{
				path: 'scheduling',
				loadComponent: () =>
					import('./features/scheduling/scheduling')
						.then(m => m.Scheduling),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'LOGISTICS_OPERATOR', 'TESTER'] }
			},

			// --- VVE SEARCH (US 4.1.10) ---
			{
				path: 'vve-search',
				loadComponent: () =>
					import('./features/vve-search/vve-search.component')
						.then(m => m.VveSearchComponent),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'LOGISTICS_OPERATOR'] }
			},

			// --- VISUALIZATION ---
			{
				path: 'visualization3d',
				component: PortSceneComponent,
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'TESTER'] }
			},

			// --- ADMIN ---
			{
				path: 'admin',
				loadComponent: () =>
					import('./features/admin/admin-menu')
						.then(m => m.AdminMenu),
				canActivate: [canActivateRole],
				data: { roles: ['ADMIN', 'TESTER'] },
				children: [
					{
						path: 'list-users',
						loadComponent: () =>
							import('./features/admin/list-users/list-users')
								.then(m => m.ListUsers)
					},
					{
						path: 'search-users',
						loadComponent: () =>
							import('./features/admin/search-users/search-users')
								.then(m => m.SearchUsers)
					},
					{
						path: 'create-user',
						loadComponent: () =>
							import('./features/admin/create-user/create-user')
								.then(m => m.CreateUser)
					},
					{
						path: 'change-role',
						loadComponent: () =>
							import('./features/admin/change-role/change-role')
								.then(m => m.ChangeRole)
					},
					{
						path: 'resend-activation',
						loadComponent: () =>
							import('./features/admin/resend-activation/resend-activation')
								.then(m => m.ResendActivation)
					},
					{
						path: 'privacy-policy',
						loadComponent: () =>
							import('./features/privacy-policy/privacy-policy-admin.component')
								.then(m => m.PrivacyPolicyAdminComponent)
					},
					{
						path: 'gdpr-requests',
						loadComponent: () =>
							import('./features/admin/gdpr/admin-gdpr.component')
								.then(m => m.AdminGdprComponent)
					},
					{
						path: 'audit-logs',
						loadComponent: () =>
							import('./features/admin/audit-logs/audit-logs.component')
								.then(m => m.AuditLogsComponent)
					}

				]
			},

			// Complete activation (authenticated)
			{
				path: 'complete-activation',
				loadComponent: () =>
					import('./features/activate/complete-activation.component')
						.then(m => m.CompleteActivationComponent)
			},

			// --- PROFILE / USER DATA (US 4.5.3) ---
			{
				path: 'profile',
				children: [
					{
						path: 'data-rights',
						loadComponent: () =>
							import('./features/profile/data-rights/data-rights.component')
								.then(m => m.DataRightsComponent)
					}
				]
			}
		]
	},

	// --- PRIVACY POLICY (US 4.5.1) - PUBLIC ACCESS (no auth required) ---
	{
		path: 'privacy-policy',
		loadComponent: () =>
			import('./features/privacy-policy/privacy-policy-view.component')
				.then(m => m.PrivacyPolicyViewComponent)
	},

	// Activation route (outside layout to validate token before auth)
	{
		path: 'activate',
		loadComponent: () =>
			import('./features/activate/activate.component')
				.then(m => m.ActivateComponent)
	},

	{ path: '**', redirectTo: '' }
];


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
				path: 'docks',
				loadComponent: () =>
					import('./features/docks/docks-menu')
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
			},

			{
				path: 'storage-areas',
				loadComponent: () =>
					import('./features/storage-areas/storage-areas-menu')
						.then(m => m.StorageAreasMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/storage-areas/search/storage-areas-search')
								.then(m => m.StorageAreasSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/storage-areas/create/storage-areas-create')
								.then(m => m.StorageAreasCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/storage-areas/update/storage-areas-update')
								.then(m => m.StorageAreasUpdate)
					}
				]
			},

			{
				path: 'organizations',
				loadComponent: () =>
					import('./features/organizations/organizations-menu')
						.then(m => m.OrganizationsMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/organizations/search/organizations-search')
								.then(m => m.OrganizationsSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/organizations/create/organizations-create')
								.then(m => m.OrganizationsCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/organizations/update/organizations-update')
								.then(m => m.OrganizationsUpdate)
					}
				]
			},

			{
				path: 'resources',
				loadComponent: () =>
					import('./features/resources/resources-menu')
						.then(m => m.ResourcesMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/resources/search/resources-search')
								.then(m => m.ResourcesSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/resources/create/resources-create')
								.then(m => m.ResourcesCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/resources/update/resources-update')
								.then(m => m.ResourcesUpdate)
					}
				]
			},

			{
				path: 'qualifications',
				loadComponent: () =>
					import('./features/qualifications/qualifications-menu')
						.then(m => m.QualificationsMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/qualifications/search/qualifications-search')
								.then(m => m.QualificationsSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/qualifications/create/qualifications-create')
								.then(m => m.QualificationsCreate)
					}
				]
			},

			{
				path: 'staff',
				loadComponent: () =>
					import('./features/staff/staff-menu')
						.then(m => m.StaffMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/staff/search/staff-search')
								.then(m => m.StaffSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/staff/create/staff-create')
								.then(m => m.StaffCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/staff/update/staff-update')
								.then(m => m.StaffUpdate)
					}
				]
			},

			{
				path: 'notifications',
				loadComponent: () =>
					import('./features/notifications/notifications-menu')
						.then(m => m.NotificationsMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/notifications/search/notifications-search')
								.then(m => m.NotificationsSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/notifications/create/notifications-create')
								.then(m => m.NotificationsCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/notifications/update/notifications-update')
								.then(m => m.NotificationsUpdate)
					}
				]
			},

			{
				path: 'manifests',
				loadComponent: () =>
					import('./features/manifests/manifests-menu')
						.then(m => m.ManifestsMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/manifests/search/manifests-search')
								.then(m => m.ManifestsSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/manifests/create/manifests-create')
								.then(m => m.ManifestsCreate)
					}
				]
			},

			{
				path: 'vessels',
				loadComponent: () =>
					import('./features/vessels/vessels-menu')
						.then(m => m.VesselsMenu),
				children: [
					{
						path: 'search',
						loadComponent: () =>
							import('./features/vessels/search/vessels-search')
								.then(m => m.VesselsSearch)
					},
					{
						path: 'create',
						loadComponent: () =>
							import('./features/vessels/create/vessels-create')
								.then(m => m.VesselsCreate)
					},
					{
						path: 'update',
						loadComponent: () =>
							import('./features/vessels/update/vessels-update')
								.then(m => m.VesselsUpdate)
					}
				]
			},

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
			}

		]
	},

	{ path: '**', redirectTo: '' }
];

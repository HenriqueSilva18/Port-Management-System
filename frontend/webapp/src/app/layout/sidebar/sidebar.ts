import { Component, inject } from '@angular/core';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatListItem, MatNavList } from '@angular/material/list';
import { MatExpansionPanel, MatExpansionPanelHeader } from '@angular/material/expansion';

interface MenuItem {
	label: string;
	route?: string;
	children?: MenuItem[];
	roles: string[];
}

@Component({
	selector: 'app-sidebar',
	standalone: true,
	templateUrl: './sidebar.html',
	imports: [
		RouterLink,
		RouterLinkActive,
		MatNavList,
		MatListItem,
		MatExpansionPanel,
		MatExpansionPanelHeader
	],
	styleUrls: ['./sidebar.scss']
})
export class Sidebar {

	public auth = inject(AUTH_SERVICE_TOKEN);
	public t = inject(TRANSLATION_SERVICE_TOKEN);



	// Menu centralizado
	menuItems: MenuItem[] = [
		{
			label: 'port_management',
			roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'],
			children: [
				{ label: 'docks', route: '/docks', roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				{ label: 'storage_areas', route: '/storage-areas', roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				{ label: 'organizations', route: '/organizations', roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			]
		},
		{
			label: 'operations',
			roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'PORT_AUTHORITY_OFFICER', 'PORT_OPERATIONS_SUPERVISOR', 'TESTER'],
			children: [
				{ label: 'resources', route: '/resources', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'qualifications', route: '/qualifications', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'staff', route: '/staff', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'operation_plans', route: '/operation-plans', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'scheduling', route: '/scheduling', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'vve_search', route: '/vve-search', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
				{ label: 'incident_types', route: '/incident-types', roles: ['PORT_AUTHORITY_OFFICER', 'ADMIN', 'TESTER'] },
				{ label: 'incidents_management', route: '/incidents', roles: ['ADMIN', 'LOGISTICS_OPERATOR', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				{ label: 'task_categories', route: '/task-categories', roles: ['ADMIN', 'PORT_OPERATIONS_SUPERVISOR', 'TESTER'] }
			]
		},
		{
			label: 'vessel_operations',
			roles: ['ADMIN', 'SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'],
			children: [
				{ label: 'vessel_types', route: '/vessel-types', roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				{ label: 'vessel_records', route: '/vessels', roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
				{ label: 'notifications', route: '/notifications', roles: ['ADMIN', 'SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
			]
		},
		{
			label: 'visualization3d',
			route: '/visualization3d',
			roles: ['ADMIN', 'TESTER']
		},
		{
			label: 'administration',
			roles: ['ADMIN', 'TESTER'],
			children: [
				{ label: 'users', route: '/admin', roles: ['ADMIN', 'TESTER'] },
				{ label: 'privacy_policy_manage', route: '/admin/privacy-policy', roles: ['ADMIN'] },
				{ label: 'data_rights_requests', route: '/admin/gdpr-requests', roles: ['ADMIN'] },
				{ label: 'audit_logs', route: '/admin/audit-logs', roles: ['ADMIN'] }
			]
		},
		{
			label: 'privacy_policy',
			route: '/privacy-policy',
			roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'LOGISTICS_OPERATOR', 'SHIPPING_AGENT_REPRESENTATIVE', 'PORT_OPERATIONS_SUPERVISOR', 'TESTER']
		}
	];



}

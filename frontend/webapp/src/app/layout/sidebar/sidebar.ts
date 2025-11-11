import { Component } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { TranslationService } from '../../core/translation.service';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {MatListItem, MatNavList} from '@angular/material/list';
import {NgFor, NgIf} from '@angular/common';
import {MatExpansionPanel, MatExpansionPanelHeader} from '@angular/material/expansion';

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
    NgFor,
    NgIf,
    MatExpansionPanel,
    MatExpansionPanelHeader
  ],
  styleUrls: ['./sidebar.scss']
})
export class Sidebar {

  constructor(
    public auth: AuthService,
    public t: TranslationService
  ) {}



  // Menu centralizado
  menuItems: MenuItem[] = [
    {
      label: 'home',
      route: '/',
      roles: ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'LOGISTICS_OPERATOR', 'SHIPPING_AGENT_REPRESENTATIVE', 'TESTER']
    },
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
      roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'],
      children: [
        { label: 'resources', route: '/resources', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
        { label: 'qualifications', route: '/qualifications', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
        { label: 'staff', route: '/staff', roles: ['LOGISTICS_OPERATOR', 'ADMIN', 'TESTER'] },
        { label: 'scheduling', route: '/scheduling', roles: ['LOGISTICS_OPERATOR', 'TESTER'] }
      ]
    },
    {
      label: 'vessel_operations',
      roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'],
      children: [
        { label: 'vessel_types', route: '/vessel-types', roles: ['PORT_AUTHORITY_OFFICER', 'TESTER'] },
        { label: 'vessel_records', route: '/vessels', roles: ['PORT_AUTHORITY_OFFICER', 'TESTER'] },
        { label: 'notifications', route: '/notifications', roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'] },
        { label: 'manifests', route: '/manifests', roles: ['SHIPPING_AGENT_REPRESENTATIVE', 'PORT_AUTHORITY_OFFICER', 'TESTER'] }
      ]
    },
    {
      label: 'visualization3d',
      route: '/visualization',
      roles: ['ADMIN', 'TESTER']
    },
    {
      label: 'administration',
      route: '/admin',
      roles: ['ADMIN', 'TESTER']
    }
  ];


}

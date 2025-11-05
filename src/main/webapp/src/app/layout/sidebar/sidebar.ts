  import {Component, inject} from '@angular/core';
  import { MatSidenavModule } from '@angular/material/sidenav';
  import { MatListModule } from '@angular/material/list';
  import { MatIconModule } from '@angular/material/icon';
  import { RouterLink, RouterLinkActive } from '@angular/router';
  import { CommonModule } from '@angular/common';
  import { TranslationService } from '../../core/translation.service';
  import { AuthService } from '../../core/auth.service';

  @Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, MatSidenavModule, MatListModule, MatIconModule, RouterLink, RouterLinkActive],
    templateUrl: './sidebar.html',
    styleUrl: './sidebar.scss'
  })
  export class Sidebar {
    t = inject(TranslationService);
    auth = inject(AuthService);
  }

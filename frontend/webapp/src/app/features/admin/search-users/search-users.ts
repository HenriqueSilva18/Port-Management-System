import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslationService } from '../../../core/services/translation.service';
import { UsersService } from '../../../core/services/users.service';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt?: string;
}

@Component({
  selector: 'app-search-users',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatSelectModule,
    MatTooltipModule
  ],
  templateUrl: './search-users.html',
  styleUrls: ['./search-users.scss']
})
export class SearchUsers {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  searchForm = this.fb.group({
    nameFilter: [''],
    emailFilter: [''],
    roleFilter: ['']
  });

  loading = signal(false);
  results = signal<User[]>([]);
  searched = signal(false);

  displayedColumns: string[] = ['id', 'name', 'email', 'role', 'actions'];

  availableRoles = [
    'ADMIN',
    'PORT_AUTHORITY_OFFICER',
    'LOGISTICS_OPERATOR',
    'SHIPPING_AGENT_REPRESENTATIVE',
    'GUEST',
    'DEACTIVATED'
  ];

  onSearch(): void {
    this.loading.set(true);
    this.results.set([]);
    this.searched.set(true);

    this.usersService.getAllUsers().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data: User[]) => {
        let filtered = data;

        // Client-side filtering
        const nameFilter = this.searchForm.value.nameFilter?.toLowerCase().trim();
        const emailFilter = this.searchForm.value.emailFilter?.toLowerCase().trim();
        const roleFilter = this.searchForm.value.roleFilter;

        if (nameFilter) {
          filtered = filtered.filter(user =>
            user.name?.toLowerCase().includes(nameFilter)
          );
        }

        if (emailFilter) {
          filtered = filtered.filter(user =>
            user.email?.toLowerCase().includes(emailFilter)
          );
        }

        if (roleFilter) {
          filtered = filtered.filter(user =>
            user.role === roleFilter
          );
        }

        this.results.set(filtered);
      },
      error: (err: any) => {
        console.error('Error searching users:', err);
      }
    });
  }

  onClear(): void {
    this.searchForm.reset();
    this.results.set([]);
    this.searched.set(false);
  }

  getRoleColor(role: string): string {
    const roleColors: { [key: string]: string } = {
      'ADMIN': 'warn',
      'PORT_AUTHORITY_OFFICER': 'primary',
      'LOGISTICS_OPERATOR': 'accent',
      'SHIPPING_AGENT_REPRESENTATIVE': 'primary',
      'GUEST': '',
      'DEACTIVATED': ''
    };
    return roleColors[role] || '';
  }
}

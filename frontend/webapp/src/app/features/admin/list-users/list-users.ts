import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslationService } from '../../../core/services/translation.service';
import { UsersService, User } from '../../../core/services/users.service';

@Component({
  selector: 'app-list-users',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './list-users.html',
  styleUrls: ['./list-users.scss']
})
export class ListUsers implements OnInit {
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  loading = signal(false);
  users = signal<User[]>([]);
  error = signal<string | null>(null);

  displayedColumns: string[] = ['id', 'name', 'email', 'role', 'status', 'actions'];
  deletingUserId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);

    this.usersService.getAllUsers().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data: User[]) => {
        this.users.set(data);
      },
      error: (err: any) => {
        console.error('Error loading users:', err);
        this.error.set(err?.message || this.t.t('error_loading_users'));
      }
    });
  }

  deleteUser(user: User): void {
    if (!confirm(`Are you sure you want to delete user ${user.name} (${user.email})?`)) {
      return;
    }

    this.deletingUserId.set(user.id);

    this.usersService.deleteUser(user.id).pipe(
      finalize(() => this.deletingUserId.set(null))
    ).subscribe({
      next: () => {
        // Remove user from list
        this.users.set(this.users().filter(u => u.id !== user.id));
      },
      error: (err: any) => {
        console.error('Error deleting user:', err);
        alert(err?.error?.errors?.[0] || err?.error?.error || 'Failed to delete user');
      }
    });
  }

  isDeleting(userId: string): boolean {
    return this.deletingUserId() === userId;
  }

  getRoleColor(role: string): string {
    const roleColors: { [key: string]: string } = {
      'ADMIN': 'warn',
      'PORT_AUTHORITY_OFFICER': 'primary',
      'LOGISTICS_OPERATOR': 'accent',
      'SHIPPING_AGENT_REPRESENTATIVE': 'primary',
      'GUEST': '',
      'TESTER': 'accent'
    };
    return roleColors[role] || '';
  }

  getStatusColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'ACTIVE': 'primary',
      'PENDING': 'accent',
      'DEACTIVATED': 'warn'
    };
    return statusColors[status] || '';
  }
}

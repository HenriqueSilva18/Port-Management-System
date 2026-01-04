import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { TranslationService } from '../../../core/services/translation.service';
import { UsersService, User } from '../../../core/services/users.service';

@Component({
  selector: 'app-change-role',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule
  ],
  templateUrl: './change-role.html',
  styleUrls: ['./change-role.scss']
})
export class ChangeRole {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  searchForm: FormGroup;
  updateForm: FormGroup;

  searchLoading = signal(false);
  updateLoading = signal(false);
  searchError = signal<string | null>(null);
  updateError = signal<string | null>(null);
  updateSuccess = signal(false);
  selectedUser = signal<User | null>(null);

  availableRoles = [
    { value: 'ADMIN', label: 'ADMIN' },
    { value: 'PORT_AUTHORITY_OFFICER', label: 'PORT_AUTHORITY_OFFICER' },
    { value: 'LOGISTICS_OPERATOR', label: 'LOGISTICS_OPERATOR' },
    { value: 'SHIPPING_AGENT_REPRESENTATIVE', label: 'SHIPPING_AGENT_REPRESENTATIVE' },
    { value: 'PORT_OPERATIONS_SUPERVISOR', label: 'PORT_OPERATIONS_SUPERVISOR' },
    { value: 'TESTER', label: 'TESTER' },
    { value: 'GUEST', label: 'GUEST' }
  ];

  constructor() {
    this.searchForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });

    this.updateForm = this.fb.group({
      newRole: ['', Validators.required]
    });
  }

  searchUser(): void {
    if (this.searchForm.invalid) {
      return;
    }

    this.searchLoading.set(true);
    this.searchError.set(null);
    this.selectedUser.set(null);
    this.updateSuccess.set(false);

    const email = this.searchForm.value.email;

    this.usersService.searchUsers({ email }).pipe(
      finalize(() => this.searchLoading.set(false))
    ).subscribe({
      next: (users: User[]) => {
        if (users.length === 0) {
          this.searchError.set(this.t.t('user_not_found'));
        } else {
          this.selectedUser.set(users[0]);
          this.updateForm.patchValue({ newRole: users[0].role });
        }
      },
      error: (err: any) => {
        console.error('Error searching user:', err);
        this.searchError.set(err?.error?.errors?.[0] || this.t.t('error_searching_user'));
      }
    });
  }

  updateRole(): void {
    if (this.updateForm.invalid || !this.selectedUser()) {
      return;
    }

    this.updateLoading.set(true);
    this.updateError.set(null);
    this.updateSuccess.set(false);

    const userId = this.selectedUser()!.id;
    const newRole = this.updateForm.value.newRole;

    this.usersService.updateUser(userId, { role: newRole }).pipe(
      finalize(() => this.updateLoading.set(false))
    ).subscribe({
      next: (updatedUser: User) => {
        this.selectedUser.set(updatedUser);
        this.updateSuccess.set(true);
      },
      error: (err: any) => {
        console.error('Error updating role:', err);
        this.updateError.set(err?.error?.errors?.[0] || this.t.t('error_updating_role'));
      }
    });
  }

  reset(): void {
    this.searchForm.reset();
    this.updateForm.reset();
    this.selectedUser.set(null);
    this.searchError.set(null);
    this.updateError.set(null);
    this.updateSuccess.set(false);
  }

  getRoleColor(role: string): string {
    const roleColors: { [key: string]: string } = {
      'ADMIN': 'warn',
      'PORT_AUTHORITY_OFFICER': 'primary',
      'LOGISTICS_OPERATOR': 'accent',
      'SHIPPING_AGENT_REPRESENTATIVE': 'primary',
      'PORT_OPERATIONS_SUPERVISOR': 'accent',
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

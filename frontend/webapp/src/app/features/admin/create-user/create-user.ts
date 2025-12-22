import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslationService } from '../../../core/services/translation.service';
import { UsersService } from '../../../core/services/users.service';

@Component({
  selector: 'app-create-user',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './create-user.html',
  styleUrls: ['./create-user.scss']
})
export class CreateUser {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  private router = inject(Router);
  t = inject(TranslationService);

  createForm: FormGroup;
  creating = signal(false);
  error = signal<string | null>(null);
  success = signal(false);

  roles = ['ADMIN', 'PORT_AUTHORITY_OFFICER', 'LOGISTICS_OPERATOR', 'SHIPPING_AGENT_REPRESENTATIVE', 'PORT_OPERATIONS_SUPERVISOR', 'GUEST', 'TESTER'];

  constructor() {
    this.createForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      name: ['', Validators.required],
      role: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.createForm.invalid) return;

    this.creating.set(true);
    this.error.set(null);
    this.success.set(false);

    this.usersService.createUser(this.createForm.value).subscribe({
      next: () => {
        this.creating.set(false);
        this.success.set(true);
        this.createForm.reset();
        
        setTimeout(() => {
          this.router.navigate(['/admin/list-users']);
        }, 2000);
      },
      error: (err) => {
        this.creating.set(false);
        this.error.set(err?.error?.errors?.join(', ') || err?.message || this.t.t('error_creating_user'));
      }
    });
  }
}

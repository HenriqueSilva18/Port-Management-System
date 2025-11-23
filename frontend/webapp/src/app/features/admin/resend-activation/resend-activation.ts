import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { UsersService } from '../../../core/services/users.service';
import { TranslationService } from '../../../core/services/translation.service';

@Component({
  selector: 'app-resend-activation',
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
    MatProgressSpinnerModule
  ],
  templateUrl: './resend-activation.html',
  styleUrls: ['./resend-activation.scss']
})
export class ResendActivation {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  loading = signal(false);
  success = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  async resendActivation() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.success.set(false);
    this.error.set(null);

    try {
      const email = this.form.value.email!;
      await this.usersService.resendActivationEmail(email);
      this.success.set(true);
      this.form.reset();
    } catch (err: any) {
      this.error.set(err?.error?.errors?.[0] || this.t.t('error_resending_activation'));
    } finally {
      this.loading.set(false);
    }
  }

  reset() {
    this.form.reset();
    this.success.set(false);
    this.error.set(null);
  }
}

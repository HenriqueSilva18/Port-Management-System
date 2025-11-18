import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { CreateVesselTypeUseCase } from '@app/application/use-cases/vessel/create-vessel-type.use-case';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
  selector: 'app-vessel-types-create',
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
  templateUrl: './vessel-types-create.html',
  styleUrls: ['./vessel-types-create.scss']
})
export class VesselTypesCreate {
  private fb = inject(FormBuilder);
  private createVesselTypeUseCase = inject(CreateVesselTypeUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private router = inject(Router);

  @ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

  loading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  createForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.required, Validators.maxLength(250)]],
    capacity: [0, [Validators.required, Validators.min(1)]],
    maxBays: [0, [Validators.required, Validators.min(1)]],
    maxRows: [0, [Validators.required, Validators.min(1)]],
    maxTier: [0, [Validators.required, Validators.min(1)]]
  });

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.createForm.invalid) {
      this.errorMessage.set(this.t.translate('form_invalid'));
      return;
    }

    this.loading.set(true);

    const input = {
      name: this.createForm.value.name!,
      description: this.createForm.value.description!,
      capacity: this.createForm.value.capacity!,
      maxBays: this.createForm.value.maxBays!,
      maxRows: this.createForm.value.maxRows!,
      maxTier: this.createForm.value.maxTier!
    };

    this.createVesselTypeUseCase.execute(input).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set(this.t.translate('success_creating'));

        if (this.formDirective) {
          this.formDirective.resetForm();
        }

        this.createForm.reset({
          name: '',
          description: '',
          capacity: 0,
          maxBays: 0,
          maxRows: 0,
          maxTier: 0
        });
      },
      error: (err: any) => {
        let processedMessage = this.t.translate('error_creating');
        let isNameError = false;

        // Handle domain errors with user-friendly messages
        if (err instanceof ValidationError) {
          processedMessage = `${this.t.translate('validation_error')}: ${err.message}`;
          if (err.message.toLowerCase().includes('name')) {
            isNameError = true;
          }
        } else if (err instanceof NotFoundError) {
          processedMessage = `${this.t.translate('not_found_error')}: ${err.message}`;
        } else if (err instanceof BusinessRuleViolationError) {
          processedMessage = `${this.t.translate('business_rule_error')}: ${err.message}`;
        } else if (err instanceof DomainError) {
          processedMessage = err.message;
        } else if (err.error && Array.isArray(err.error) && err.error.length > 0) {
          processedMessage = err.error[0];
          if (processedMessage.toLowerCase().includes('name')) {
            isNameError = true;
          }
        } else if (err.error && typeof err.error === 'string') {
          processedMessage = err.error;
        }

        this.errorMessage.set(processedMessage);
        this.successMessage.set(null);

        if (isNameError) {
          this.createForm.get('name')?.setErrors({ 'apiError': true });
        }
      }
    });
  }

  onFieldFocus(controlName: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const control = this.createForm.get(controlName);
    if (control && control.hasError('apiError')) {
      control.setErrors(null);
      control.updateValueAndValidity();
    }

    const numericFields = ['capacity', 'maxBays', 'maxRows', 'maxTier'];
    if (numericFields.includes(controlName) && control && control.value === 0) {
      control.setValue(null);
    }
  }

  onBlur(controlName: 'capacity' | 'maxBays' | 'maxRows' | 'maxTier'): void {
    const control = this.createForm.get(controlName);
    if (control && control.value === null) {
      control.setValue(0);
    }
  }

  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.formDirective) {
      this.formDirective.resetForm();
    }

    this.createForm.reset({
      name: '',
      description: '',
      capacity: 0,
      maxBays: 0,
      maxRows: 0,
      maxTier: 0
    });
  }
}

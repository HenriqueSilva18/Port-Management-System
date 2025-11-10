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
import { VesselTypesService } from '../../../core/services/vessel-types.service';
import { TranslationService } from '../../../core/translation.service';
import { UserFeedbackService } from '../../../core/services/user-feedback.service';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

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
  // Dependency injection
  private fb = inject(FormBuilder);
  private api = inject(VesselTypesService);
  t = inject(TranslationService);
  private router = inject(Router);
  private feedback = inject(UserFeedbackService);

  @ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

  loading = signal(false);

  createForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.required, Validators.maxLength(250)]],
    capacity: [0, [Validators.required, Validators.min(1)]],
    maxBays: [0, [Validators.required, Validators.min(1)]],
    maxRows: [0, [Validators.required, Validators.min(1)]],
    maxTier: [0, [Validators.required, Validators.min(1)]]
  });

  onSubmit(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      this.feedback.showError('form_invalid');
      return;
    }

    this.loading.set(true);

    const body: VesselTypeDto = {
      name: this.createForm.value.name!,
      description: this.createForm.value.description!,
      capacity: this.createForm.value.capacity!,
      maxBays: this.createForm.value.maxBays!,
      maxRows: this.createForm.value.maxRows!,
      maxTier: this.createForm.value.maxTier!
    };

    this.api.createVesselType({ body }).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => {
        this.feedback.showSuccess('success_creating');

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
        console.error('Error creating vessel type:', err);

        // Check if error is related to the name field
        let isNameError = false;
        if (err.error) {
          let errorMessage = '';
          if (Array.isArray(err.error) && err.error.length > 0) {
            errorMessage = err.error[0];
          } else if (typeof err.error === 'string') {
            errorMessage = err.error;
          }
          
          if (errorMessage.toLowerCase().includes('name')) {
            isNameError = true;
          }
        }

        // Use handleApiError to properly handle both translation keys and raw API messages
        this.feedback.handleApiError(err, 'error_creating');

        // Mark error on specific field if it's a name error
        if (isNameError) {
          this.createForm.get('name')?.setErrors({ 'apiError': true });
        }
      }
    });
  }

  onFieldFocus(controlName: string): void {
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

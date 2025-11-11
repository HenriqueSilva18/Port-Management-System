import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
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
  // Injeção de dependências
  private fb = inject(FormBuilder);
  private api = inject(VesselTypesService);
  t = inject(TranslationService);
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
      this.errorMessage.set(this.t.t('form_invalid'));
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
        this.successMessage.set(this.t.t('success_creating'));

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
        console.error('Erro ao criar vessel type:', err);

        let processedMessage = this.t.t('error_creating');
        let isNameError = false;

        if (err.error && Array.isArray(err.error) && err.error.length > 0) {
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

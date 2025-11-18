import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { GetVesselTypeByNameUseCase } from '@app/application/use-cases/vessel/get-vessel-type-by-name.use-case';
import { UpdateVesselTypeUseCase } from '@app/application/use-cases/vessel/update-vessel-type.use-case';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
  selector: 'app-vessel-types-update',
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
  templateUrl: './vessel-types-update.html',
  styleUrls: ['./vessel-types-update.scss']
})
export class VesselTypesUpdate {
  private fb = inject(FormBuilder);
  private getVesselTypeByNameUseCase = inject(GetVesselTypeByNameUseCase);
  private updateVesselTypeUseCase = inject(UpdateVesselTypeUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private router = inject(Router);

  vesselLoaded = signal(false);
  loadingFetch = signal(false);
  loadingUpdate = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  updateForm = this.fb.group({
    name: ['', [Validators.required]],
    description: ['', [Validators.maxLength(250)]],
    capacity: [0, [Validators.required, Validators.min(1)]],
    maxBays: [0, [Validators.required, Validators.min(1)]],
    maxRows: [0, [Validators.required, Validators.min(1)]],
    maxTier: [0, [Validators.required, Validators.min(1)]]
  });

  onFetchData(): void {
    if (this.updateForm.get('name')?.invalid) {
      return;
    }

    this.loadingFetch.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.vesselLoaded.set(false);

    const name = this.updateForm.value.name!;

    this.getVesselTypeByNameUseCase.execute(name).pipe(
      finalize(() => this.loadingFetch.set(false))
    ).subscribe({
      next: (vesselType: VesselType | null) => {
        if (vesselType) {
          this.updateForm.patchValue({
            name: vesselType.name,
            description: vesselType.description,
            capacity: vesselType.capacity ?? 0,
            maxBays: vesselType.maxBays ?? 0,
            maxRows: vesselType.maxRows ?? 0,
            maxTier: vesselType.maxTier ?? 0
          });
          this.updateForm.get('name')?.disable();
          this.vesselLoaded.set(true);
        } else {
          this.errorMessage.set(this.t.translate('error_vessel_type_not_found'));
          this.vesselLoaded.set(false);
        }
      },
      error: (err: any) => {
        // Handle domain errors with user-friendly messages
        if (err instanceof NotFoundError) {
          this.errorMessage.set(`${this.t.translate('not_found_error')}: ${err.message}`);
        } else if (err instanceof ValidationError) {
          this.errorMessage.set(`${this.t.translate('validation_error')}: ${err.message}`);
        } else if (err instanceof BusinessRuleViolationError) {
          this.errorMessage.set(`${this.t.translate('business_rule_error')}: ${err.message}`);
        } else if (err instanceof DomainError) {
          this.errorMessage.set(err.message);
        } else if (err.status === 404) {
          this.errorMessage.set(this.t.translate('error_vessel_type_not_found'));
        } else {
          this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
        }
        this.vesselLoaded.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.updateForm.invalid) {
      this.errorMessage.set(this.t.translate('form_invalid'));
      return;
    }

    this.loadingUpdate.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue = this.updateForm.getRawValue();

    const input = {
      name: formValue.name!,
      description: formValue.description ?? undefined,
      capacity: formValue.capacity ?? undefined,
      maxBays: formValue.maxBays ?? undefined,
      maxRows: formValue.maxRows ?? undefined,
      maxTier: formValue.maxTier ?? undefined
    };

    this.updateVesselTypeUseCase.execute(input).pipe(
      finalize(() => this.loadingUpdate.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set(this.t.translate('success_updating'));
      },
      error: (err: any) => {
        // Handle domain errors with user-friendly messages
        if (err instanceof ValidationError) {
          this.errorMessage.set(`${this.t.translate('validation_error')}: ${err.message}`);
        } else if (err instanceof NotFoundError) {
          this.errorMessage.set(`${this.t.translate('not_found_error')}: ${err.message}`);
        } else if (err instanceof BusinessRuleViolationError) {
          this.errorMessage.set(`${this.t.translate('business_rule_error')}: ${err.message}`);
        } else if (err instanceof DomainError) {
          this.errorMessage.set(err.message);
        } else {
          this.errorMessage.set(this.getApiErrorMessage(err, 'error_updating'));
        }
        this.successMessage.set(null);
      }
    });
  }

  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.vesselLoaded.set(false);

    this.updateForm.reset({
      name: '',
      description: '',
      capacity: 0,
      maxBays: 0,
      maxRows: 0,
      maxTier: 0
    });

    this.updateForm.get('name')?.enable();
  }

  private getApiErrorMessage(err: any, defaultKey: string): string {
    if (err.error && Array.isArray(err.error) && err.error.length > 0) {
      return err.error[0];
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    if (err.statusText) {
      return `${err.status} ${err.statusText}`;
    }
    return this.t.translate(defaultKey);
  }
}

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
import { VesselTypesService } from '../../../core/services/vessel-types.service';
import { TranslationService } from '../../../core/translation.service';
import { UserFeedbackService } from '../../../core/services/user-feedback.service';
import { UpdateVesselTypeDto } from '../../../api/models/update-vessel-type-dto';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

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
  private api = inject(VesselTypesService);
  t = inject(TranslationService);
  private router = inject(Router);
  private feedback = inject(UserFeedbackService);

  vesselLoaded = signal(false);
  loadingFetch = signal(false);
  loadingUpdate = signal(false);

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
      this.updateForm.get('name')?.markAsTouched();
      this.feedback.showError('field_required');
      return;
    }

    this.loadingFetch.set(true);
    this.vesselLoaded.set(false);

    const name = this.updateForm.value.name!;

    this.api.getVesselTypeByName({ name }).pipe(
      finalize(() => this.loadingFetch.set(false))
    ).subscribe({
      next: (data: VesselTypeDto) => {
        this.updateForm.patchValue(data);
        this.updateForm.get('name')?.disable();
        this.vesselLoaded.set(true);
      },
      error: (err: any) => {
        if (err.status === 404) {
          this.feedback.showError('error_vessel_type_not_found');
        } else {
          this.feedback.handleApiError(err, 'error_fetching');
        }
        this.vesselLoaded.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.updateForm.invalid) {
      this.updateForm.markAllAsTouched();
      this.feedback.showError('form_invalid');
      return;
    }

    this.loadingUpdate.set(true);

    const formValue = this.updateForm.getRawValue();
    const name = formValue.name!;

    const body: UpdateVesselTypeDto = {
      description: formValue.description ?? undefined,
      capacity: formValue.capacity ?? undefined,
      maxBays: formValue.maxBays ?? undefined,
      maxRows: formValue.maxRows ?? undefined,
      maxTier: formValue.maxTier ?? undefined
    };

    this.api.updateVesselType({ name, body }).pipe(
      finalize(() => this.loadingUpdate.set(false))
    ).subscribe({
      next: () => {
        this.feedback.showSuccess('success_updating');
      },
      error: (err: any) => {
        this.feedback.handleApiError(err, 'error_updating');
      }
    });
  }

  onClear(): void {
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
}

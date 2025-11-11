import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { DocksService } from '../../../core/services/docks.service';
import { VesselTypesService } from '../../../core/services/vessel-types.service';
import { TranslationService } from '../../../core/translation.service';
import { DockInputDto } from '../../../api/models/dock-input-dto';
import { DockDto } from '../../../api/models/dock-dto';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

@Component({
  selector: 'app-docks-update',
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
    MatProgressSpinnerModule,
    MatSelectModule
  ],
  templateUrl: './docks-update.html',
  styleUrls: ['./docks-update.scss']
})
export class DocksUpdate implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(DocksService);
  private vesselTypesApi = inject(VesselTypesService);
  t = inject(TranslationService);

  dockLoaded = signal(false);
  loadingFetch = signal(false);
  loadingUpdate = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  vesselTypesList = signal<VesselTypeDto[]>([]);
  loadingVesselTypes = signal(false);

  updateForm = this.fb.group({
    id: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(50)]],
    location: ['', [Validators.required]],
    length: [0, [Validators.required, Validators.min(0.1)]],
    depth: [0, [Validators.required, Validators.min(0.1)]],
    maxDraft: [0, [Validators.required, Validators.min(0.1)]],
    allowedVesselTypeNames: [[] as string[], [Validators.required, Validators.minLength(1)]]
  });

  ngOnInit(): void {
    this.loadingVesselTypes.set(true);
    this.vesselTypesApi.searchVesselTypes({}).pipe(
      finalize(() => this.loadingVesselTypes.set(false))
    ).subscribe({
      next: (data) => {
        this.vesselTypesList.set(data);
      },
      error: (err) => {
        console.error('Erro a carregar tipos de navio:', err);
        this.errorMessage.set(this.t.t('error_fetching'));
      }
    });
  }

  onFetchData(): void {
    if (this.updateForm.get('id')?.invalid) {
      return;
    }
    this.loadingFetch.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.dockLoaded.set(false);

    const id = this.updateForm.value.id!;

    this.api.getDockById({ id }).pipe(
      finalize(() => this.loadingFetch.set(false))
    ).subscribe({
      next: (data: DockDto) => {
        this.updateForm.patchValue(data);
        this.updateForm.get('allowedVesselTypeNames')?.setValue(
          (data.allowedVesselTypeNames ?? [])
        );
        this.updateForm.get('id')?.disable();
        this.dockLoaded.set(true);
      },
      error: (err: any) => {
        this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching_dock'));
        this.dockLoaded.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.updateForm.invalid) {
      this.errorMessage.set(this.t.t('form_invalid'));
      return;
    }
    this.loadingUpdate.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue = this.updateForm.getRawValue();
    const id = formValue.id!;

    const body: DockInputDto = {
      name: formValue.name!,
      location: formValue.location!,
      length: formValue.length!,
      depth: formValue.depth!,
      maxDraft: formValue.maxDraft!,
      allowedVesselTypeNames: formValue.allowedVesselTypeNames!
    };

    this.api.updateDock({ id, body }).pipe(
      finalize(() => this.loadingUpdate.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set(this.t.t('success_updating_dock'));
      },
      error: (err: any) => {
        this.errorMessage.set(this.getApiErrorMessage(err, 'error_updating_dock'));
        this.successMessage.set(null);
      }
    });
  }

  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.dockLoaded.set(false);

    this.updateForm.reset({
      id: '',
      name: '',
      location: '',
      length: 0,
      depth: 0,
      maxDraft: 0,
      allowedVesselTypeNames: []
    });
    this.updateForm.get('id')?.enable();
  }

  private getApiErrorMessage(err: any, defaultKey: string): string {
    if (err.error && Array.isArray(err.error) && err.error.length > 0) {
      return err.error.join(', ');
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    if (err.statusText) {
      return `${err.status} ${err.statusText}`;
    }
    return this.t.t(defaultKey);
  }
}

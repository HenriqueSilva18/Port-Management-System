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
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { GetDockByIdUseCase } from '@app/application/use-cases/dock/get-dock-by-id.use-case';
import { UpdateDockUseCase } from '@app/application/use-cases/dock/update-dock.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';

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
  private getDockByIdUseCase = inject(GetDockByIdUseCase);
  private updateDockUseCase = inject(UpdateDockUseCase);
  private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  dockLoaded = signal(false);
  loadingFetch = signal(false);
  loadingUpdate = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  vesselTypesList = signal<VesselType[]>([]);
  loadingVesselTypes = signal(false);

  updateForm = this.fb.group({
    id: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.maxLength(50)]],
    location: ['', [Validators.required]],
    x: [0, [Validators.required]],
    y: [0, [Validators.required]],
    z: [0, [Validators.required]],
    width: [0, [Validators.required, Validators.min(0.1)]],
    height: [0, [Validators.required, Validators.min(0.1)]],
    depth: [0, [Validators.required, Validators.min(0.1)]],
    allowedVesselTypeNames: [[] as string[], [Validators.required, Validators.minLength(1)]]
  });

  ngOnInit(): void {
    this.loadingVesselTypes.set(true);
    this.listVesselTypesUseCase.execute().pipe(
      finalize(() => this.loadingVesselTypes.set(false))
    ).subscribe({
      next: (vesselTypes) => {
        this.vesselTypesList.set(vesselTypes);
      },
      error: (err) => {
        console.error('Erro a carregar tipos de navio:', err);
        this.errorMessage.set(this.t.translate('error_fetching'));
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

    this.getDockByIdUseCase.execute(id).pipe(
      finalize(() => this.loadingFetch.set(false))
    ).subscribe({
      next: (dock: Dock | null) => {
        if (!dock) {
          this.errorMessage.set(this.t.translate('dock_not_found'));
          this.dockLoaded.set(false);
          return;
        }

        // Populate form with dock entity data
        this.updateForm.patchValue({
          name: dock.name,
          location: dock.location,
          x: dock.coordinates.x,
          y: dock.coordinates.y,
          z: dock.coordinates.z,
          width: dock.dimensions.width,
          height: dock.dimensions.height,
          depth: dock.dimensions.depth
        });

        this.updateForm.get('allowedVesselTypeNames')?.setValue(
          dock.allowedVesselTypes.map(vt => vt.name)
        );
        this.updateForm.get('id')?.disable();
        this.dockLoaded.set(true);
      },
      error: (err: any) => {
        if (err instanceof NotFoundError) {
          this.errorMessage.set(err.message);
        } else {
          this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching_dock'));
        }
        this.dockLoaded.set(false);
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

    try {
      // Create value objects
      const coordinates = new Coordinates(
        formValue.x!,
        formValue.y!,
        formValue.z!
      );

      const dimensions = new Dimensions(
        formValue.width!,
        formValue.height!,
        formValue.depth!
      );

      // Find selected vessel types
      const selectedVesselTypes = this.vesselTypesList().filter(vt =>
        formValue.allowedVesselTypeNames!.includes(vt.name)
      );

      // Execute use case
      this.updateDockUseCase.execute({
        id: formValue.id!,
        name: formValue.name!,
        location: formValue.location!,
        coordinates,
        dimensions,
        allowedVesselTypes: selectedVesselTypes
      }).pipe(
        finalize(() => this.loadingUpdate.set(false))
      ).subscribe({
        next: () => {
          this.successMessage.set(this.t.translate('success_updating_dock'));
        },
        error: (err: any) => {
          if (err instanceof ValidationError) {
            this.errorMessage.set(err.message);
          } else {
            this.errorMessage.set(this.getApiErrorMessage(err, 'error_updating_dock'));
          }
          this.successMessage.set(null);
        }
      });
    } catch (err: any) {
      this.loadingUpdate.set(false);
      if (err instanceof ValidationError || err instanceof Error) {
        this.errorMessage.set(err.message);
      } else {
        this.errorMessage.set(this.t.translate('error_updating_dock'));
      }
      this.successMessage.set(null);
    }
  }

  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.dockLoaded.set(false);

    this.updateForm.reset({
      id: '',
      name: '',
      location: '',
      x: 0,
      y: 0,
      z: 0,
      width: 0,
      height: 0,
      depth: 0,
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
    return this.t.translate(defaultKey);
  }
}

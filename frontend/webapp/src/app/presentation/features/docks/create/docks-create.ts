import { Component, inject, signal, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective, FormControl } from '@angular/forms';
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
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { CreateDockUseCase } from '@app/application/use-cases/dock/create-dock.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { ValidationError } from '@app/domain/errors/validation.error';

@Component({
  selector: 'app-docks-create',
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
  templateUrl: './docks-create.html',
  styleUrls: ['./docks-create.scss']
})
export class DocksCreate implements OnInit {
  private fb = inject(FormBuilder);
  private createDockUseCase = inject(CreateDockUseCase);
  private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  @ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

  loading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  vesselTypesList = signal<VesselType[]>([]);
  loadingVesselTypes = signal(false);

  createForm = this.fb.group({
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

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.createForm.invalid) {
      this.errorMessage.set(this.t.translate('form_invalid'));
      return;
    }

    this.loading.set(true);
    const formValue = this.createForm.value;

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
      this.createDockUseCase.execute({
        id: formValue.id!,
        name: formValue.name!,
        location: formValue.location!,
        coordinates,
        dimensions,
        allowedVesselTypes: selectedVesselTypes
      }).pipe(
        finalize(() => this.loading.set(false))
      ).subscribe({
        next: () => {
          this.successMessage.set(this.t.translate('success_creating_dock'));
          if (this.formDirective) {
            this.formDirective.resetForm();
          }
          this.resetForm();
        },
        error: (err: any) => {
          if (err instanceof ValidationError) {
            this.errorMessage.set(err.message);
          } else {
            this.errorMessage.set(this.getApiErrorMessage(err, 'error_creating_dock'));
          }
          this.successMessage.set(null);
        }
      });
    } catch (err: any) {
      this.loading.set(false);
      if (err instanceof ValidationError || err instanceof Error) {
        this.errorMessage.set(err.message);
      } else {
        this.errorMessage.set(this.t.translate('error_creating_dock'));
      }
      this.successMessage.set(null);
    }
  }

  private resetForm(): void {
    this.createForm.reset({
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
  }

  onFieldFocus(controlName: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const numericFields = ['x', 'y', 'z', 'width', 'height', 'depth'];
    if (numericFields.includes(controlName)) {
      const control = this.createForm.get(controlName);
      if (control && control.value === 0) {
        control.setValue(null);
      }
    }
  }

  onBlur(controlName: 'x' | 'y' | 'z' | 'width' | 'height' | 'depth'): void {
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
    this.resetForm();
  }

  private getApiErrorMessage(err: any, defaultKey: string): string {
    if (err.error && Array.isArray(err.error) && err.error.length > 0) {
      return err.error.join(', ');
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    return this.t.translate(defaultKey);
  }
}

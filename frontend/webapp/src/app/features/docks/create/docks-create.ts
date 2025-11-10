import { Component, inject, signal, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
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
import { UserFeedbackService } from '../../../core/services/user-feedback.service';
import { DockInputDto } from '../../../api/models/dock-input-dto';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';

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
  private api = inject(DocksService);
  private vesselTypesApi = inject(VesselTypesService);
  t = inject(TranslationService);
  private feedback = inject(UserFeedbackService);

  @ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

  loading = signal(false);

  vesselTypesList = signal<VesselTypeDto[]>([]);
  loadingVesselTypes = signal(false);

  createForm = this.fb.group({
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
        this.feedback.handleApiError(err, 'error_fetching');
      }
    });
  }

  onSubmit(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      this.feedback.showError('form_invalid');
      return;
    }

    this.loading.set(true);
    const formValue = this.createForm.value;

    const body: DockInputDto = {
      name: formValue.name!,
      location: formValue.location!,
      length: formValue.length!,
      depth: formValue.depth!,
      maxDraft: formValue.maxDraft!,
      allowedVesselTypeNames: formValue.allowedVesselTypeNames!
    };

    this.api.createDock({ body }).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => {
        this.feedback.showSuccess('success_creating_dock');
        if (this.formDirective) {
          this.formDirective.resetForm();
        }
        this.resetForm();
      },
      error: (err: any) => {
        this.feedback.handleApiError(err, 'error_creating_dock');
      }
    });
  }

  private resetForm(): void {
    this.createForm.reset({
      name: '',
      location: '',
      length: 0,
      depth: 0,
      maxDraft: 0,
      allowedVesselTypeNames: []
    });
  }

  onFieldFocus(controlName: string): void {
    const numericFields = ['length', 'depth', 'maxDraft'];
    if (numericFields.includes(controlName)) {
      const control = this.createForm.get(controlName);
      if (control && control.value === 0) {
        control.setValue(null);
      }
    }
  }

  onBlur(controlName: 'length' | 'depth' | 'maxDraft'): void {
    const control = this.createForm.get(controlName);
    if (control && control.value === null) {
      control.setValue(0);
    }
  }

  onClear(): void {
    if (this.formDirective) {
      this.formDirective.resetForm();
    }
    this.resetForm();
  }
}

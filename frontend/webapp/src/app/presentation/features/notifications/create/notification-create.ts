import { Component, OnDestroy, OnInit, inject, signal, ViewChild, computed } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';

// Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTabsModule } from '@angular/material/tabs';

// Core Services
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../../../core/auth.service';

// Application Layer
import { CreateNotificationUseCase } from '@app/application/use-cases/notification/create-notification.use-case';

// Domain Models
import { CargoType } from '@app/domain/models/notification/cargo-type.value-object';
import { Notification } from '@app/domain/models/notification/notification.entity';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

// API Models & Enums (for form compatibility)
import { CARGO_TYPE } from '../../../../api/models/cargo-type-array';
import { OperationType } from '../../../../api/models/operation-type';

@Component({
  selector: 'app-notification-create',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatExpansionModule,
    MatTabsModule
  ],
  templateUrl: './notification-create.html',
  styleUrls: ['./notification-create.scss']
})
export class NotificationCreate implements OnInit, OnDestroy {
  // --- Injections ---
  private fb = inject(FormBuilder);
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private createNotificationUseCase = inject(CreateNotificationUseCase);
  private auth = inject(AuthService);

  @ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

  // --- Form Definition ---
  createForm: FormGroup;

  // --- State Signals ---
  loading = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  // --- Enums for Template ---
  cargoTypes = CARGO_TYPE;
  operationTypes = {
    UNLOADING: 0 as OperationType,
    LOADING: 1 as OperationType
  };
  private HAZMAT_VALUE: CargoType = 3;

  // --- Subscriptions ---
  private cargoTypeSubscription: Subscription | undefined;

  // --- Computed Signals for Manifest Buttons ---
  canAddUnloading = computed(() => !this.manifests.value.some((m: any) => m.operationType === this.operationTypes.UNLOADING));
  canAddLoading = computed(() => !this.manifests.value.some((m: any) => m.operationType === this.operationTypes.LOADING));

  constructor() {
    this.createForm = this.fb.group({
      vesselIMO: ['', [Validators.required, Validators.pattern(/^IMO\d{7}$/)]],
      cargoVolume: [null, [Validators.required, Validators.min(1)]],

      expectedArrivalDate: [null, [Validators.required]],
      expectedArrivalTime: [null, [Validators.required]], // Single time control
      expectedDepartureDate: [null, [Validators.required]],
      expectedDepartureTime: [null, [Validators.required]], // Single time control

      cargoType: [null, [Validators.required]],
      specialRequirements: [''],

      crewInfo: this.fb.group({
        captainName: ['', [Validators.required]],
        numCrewMembers: [null, [Validators.required, Validators.min(0)]],
        safetyOfficers: this.fb.array([])
      }),

      manifests: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.subscribeToCargoTypeChanges();
  }

  ngOnDestroy(): void {
    this.cargoTypeSubscription?.unsubscribe();
  }

  // --- FormArray Getters & Methods (SafetyOfficers) ---
  get safetyOfficers(): FormArray {
    return this.createForm.get('crewInfo.safetyOfficers') as FormArray;
  }
  private newSafetyOfficer(): FormGroup {
    return this.fb.group({
      citizenId: ['', [Validators.required]],
      name: ['', [Validators.required]],
      nationality: ['', [Validators.required]]
    });
  }
  addSafetyOfficer(): void {
    this.safetyOfficers.push(this.newSafetyOfficer());
  }
  removeSafetyOfficer(index: number): void {
    this.safetyOfficers.removeAt(index);
  }

  // --- Manifests FormArray Logic ---
  get manifests(): FormArray {
    return this.createForm.get('manifests') as FormArray;
  }
  private newManifest(operationType: OperationType): FormGroup {
    return this.fb.group({
      description: [''],
      operationType: [operationType],
      manifestEntries: this.fb.array([])
    });
  }
  private newManifestEntry(): FormGroup {
    return this.fb.group({
      containerISO: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}\d{7}$/)]],
      description: ['', [Validators.required]],
      cargoType: [null, [Validators.required]],
      bay: [null, [Validators.required, Validators.min(0)]],
      row: [null, [Validators.required, Validators.min(0)]],
      tier: [null, [Validators.required, Validators.min(0)]]
    });
  }
  addManifest(opType: OperationType): void {
    if (opType === this.operationTypes.UNLOADING && this.canAddUnloading()) {
      this.manifests.push(this.newManifest(opType));
    }
    if (opType === this.operationTypes.LOADING && this.canAddLoading()) {
      this.manifests.push(this.newManifest(opType));
    }
  }
  removeManifest(manifestIndex: number): void {
    this.manifests.removeAt(manifestIndex);
  }
  getManifestEntries(manifestIndex: number): FormArray {
    return this.manifests.at(manifestIndex).get('manifestEntries') as FormArray;
  }
  addManifestEntry(manifestIndex: number): void {
    this.getManifestEntries(manifestIndex).push(this.newManifestEntry());
  }
  removeManifestEntry(manifestIndex: number, entryIndex: number): void {
    this.getManifestEntries(manifestIndex).removeAt(entryIndex);
  }

  // --- Dynamic Validation ---
  private subscribeToCargoTypeChanges(): void {
    const cargoTypeControl = this.createForm.get('cargoType');
    if (!cargoTypeControl) return;

    this.cargoTypeSubscription = cargoTypeControl.valueChanges.subscribe(value => {
      const safetyOfficersArray = this.safetyOfficers;
      if (value === this.HAZMAT_VALUE) {
        safetyOfficersArray.setValidators(Validators.minLength(1));
      } else {
        safetyOfficersArray.clearValidators();
      }
      safetyOfficersArray.updateValueAndValidity();
    });
  }

  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    if (this.formDirective) {
      this.formDirective.resetForm();
    }
    this.createForm.reset({
      expectedArrivalTime: null,
      expectedDepartureTime: null
    });
    this.safetyOfficers.clear();
    this.manifests.clear();
  }

  onSubmit(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);

    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      this.errorMessage.set(this.t.translate('form_invalid'));
      return;
    }

    this.loading.set(true);
    const formValue = this.createForm.value;

    try {
      // Create domain entity from form values
      const notificationData = {
        vesselIMO: formValue.vesselIMO,
        cargoVolume: formValue.cargoVolume,
        cargoType: formValue.cargoType,
        specialRequirements: formValue.specialRequirements,
        crewInfo: formValue.crewInfo,
        manifests: formValue.manifests,
        expectedArrival: this.combineDateTime(formValue.expectedArrivalDate, formValue.expectedArrivalTime),
        expectedDeparture: this.combineDateTime(formValue.expectedDepartureDate, formValue.expectedDepartureTime),
        representativeCitizenId: 'REPRESENTATIVE_CITIZEN_ID_PLACEHOLDER'
      };

      console.log('Submitting Notification:', notificationData);

      this.createNotificationUseCase.execute(notificationData).pipe(
        finalize(() => this.loading.set(false))
      ).subscribe({
        next: (newNotification: Notification) => {
          this.successMessage.set(this.t.translate('notification_create_success') + newNotification.id);
          this.onClear();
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
            this.errorMessage.set(this.getApiErrorMessage(err, 'notification_create_error'));
          }
        }
      });
    } catch (err: any) {
      // Handle synchronous validation errors
      this.loading.set(false);
      if (err instanceof ValidationError) {
        this.errorMessage.set(err.message);
      } else {
        this.errorMessage.set(err.message || this.t.translate('notification_create_error'));
      }
    }
  }

  private combineDateTime(date: Date, time: string): string {
    if (!date || !time) return '';

    const [hour, minute] = time.split(':');
    const newDate = new Date(date.getTime());

    newDate.setHours(parseInt(hour, 10), parseInt(minute, 10), 0, 0);
    return newDate.toISOString();
  }

  private getApiErrorMessage(err: any, defaultKey: string): string {
    if (err.error && Array.isArray(err.error) && err.error.length > 0) {
      return err.error.join(', ');
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    if (err.error?.errors) {
      try {
        const validationErrors = Object.values(err.error.errors).flat();
        return (validationErrors as string[]).join('; ');
      } catch (e) { /* fallback */ }
    }
    return this.t.translate(defaultKey);
  }
}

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
import { AuthService } from '../../../core/auth.service';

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
import { CARGO_TYPE } from '../../../api/models/cargo-type-array';
import { OperationType } from '../../../api/models/operation-type';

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

	// --- Tab Selection ---
	selectedManifestTabIndex: number = 0;

	constructor() {
		this.createForm = this.fb.group({
			vesselIMO: ['', [Validators.required, Validators.pattern(/^IMO\d{7}$/)]],
			cargoVolume: [null, [Validators.required, Validators.min(1), Validators.max(999999)]],

			expectedArrivalDate: [null, [Validators.required]],
			expectedArrivalTime: [null, [Validators.required]], // Single time control
			expectedDepartureDate: [null, [Validators.required]],
			expectedDepartureTime: [null, [Validators.required]], // Single time control

			cargoType: [null, [Validators.required]],
			specialRequirements: ['', [Validators.maxLength(500)]],

			crewInfo: this.fb.group({
				captainName: ['', [Validators.required, Validators.maxLength(100)]],
				numCrewMembers: [null, [Validators.required, Validators.min(0), Validators.max(9999)]],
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
			citizenId: ['', [Validators.required, Validators.maxLength(50)]],
			name: ['', [Validators.required, Validators.maxLength(100)]],
			nationality: ['', [Validators.required, Validators.maxLength(50)]]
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
			description: ['', [Validators.maxLength(200)]],
			operationType: [operationType],
			manifestEntries: this.fb.array([])
		});
	}
	private newManifestEntry(): FormGroup {
		return this.fb.group({
			containerISO: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}\d{7}$/)]],
			description: ['', [Validators.required, Validators.maxLength(200)]],
			cargoType: [null, [Validators.required]],
			bay: [null, [Validators.required, Validators.min(0)]],
			row: [null, [Validators.required, Validators.min(0)]],
			tier: [null, [Validators.required, Validators.min(0)]]
		});
	}
	addManifest(opType: OperationType): void {
		// Check if manifest of this type already exists
		const existingIndex = this.manifests.value.findIndex((m: any) => m.operationType === opType);

		if (existingIndex !== -1) {
			// Manifest exists, switch to that tab
			this.selectedManifestTabIndex = existingIndex;
		} else {
			// Manifest doesn't exist, create new one
			this.manifests.push(this.newManifest(opType));
			// Switch to the newly created tab
			this.selectedManifestTabIndex = this.manifests.length - 1;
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
			// Don't show generic error - let field-specific errors show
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
				// TODO: Replace with actual representative citizen ID from your database
				// Check your database for a valid representative citizen ID (max 30 chars)
				representativeCitizenId: '123456789' // CHANGE THIS to a valid ID from your database!
			};

			console.log('=== Submitting Notification ===');
			console.log('Form Value:', formValue);
			console.log('Notification Data:', notificationData);
			console.log('Form Valid:', this.createForm.valid);
			console.log('Form Errors:', this.getFormValidationErrors());

			this.createNotificationUseCase.execute(notificationData).pipe(
				finalize(() => this.loading.set(false))
			).subscribe({
				next: (newNotification: Notification) => {
					console.log('Notification created successfully:', newNotification);
					this.successMessage.set(this.t.translate('notification_create_success') + newNotification.id);
					this.onClear();
				},
				error: (err: any) => {
					console.error('=== Error Creating Notification ===');
					console.error('Error object:', err);
					console.error('Error status:', err.status);
					console.error('Error error:', err.error);

					// Handle domain errors with user-friendly messages
					if (err instanceof ValidationError) {
						this.errorMessage.set(err.message);
					} else if (err instanceof NotFoundError) {
						this.errorMessage.set(err.message);
					} else if (err instanceof BusinessRuleViolationError) {
						this.errorMessage.set(err.message);
					} else if (err instanceof DomainError) {
						this.errorMessage.set(err.message);
					} else {
						// Extract specific error message from API response
						const apiError = this.extractApiError(err);
						this.errorMessage.set(apiError || this.t.translate('notification_create_error'));
					}
				}
			});
		} catch (err: any) {
			// Handle synchronous validation errors
			this.loading.set(false);
			this.errorMessage.set(err.message || this.t.translate('notification_create_error'));
		}
	}

	private combineDateTime(date: Date, time: string): string {
		if (!date || !time) return '';

		const [hour, minute] = time.split(':');
		const newDate = new Date(date.getTime());

		newDate.setHours(parseInt(hour, 10), parseInt(minute, 10), 0, 0);
		return newDate.toISOString();
	}

	private getFormValidationErrors(): any {
		const errors: any = {};
		Object.keys(this.createForm.controls).forEach(key => {
			const control = this.createForm.get(key);
			if (control && control.errors) {
				errors[key] = control.errors;
			}
		});
		return errors;
	}

	private extractApiError(err: any): string | null {
		console.error('API Error:', err);

		// Try to extract specific error messages from API response
		if (err.error && Array.isArray(err.error) && err.error.length > 0) {
			return err.error.join(', ');
		}
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}

		// Handle ASP.NET Core validation errors (most common format)
		if (err.error?.errors) {
			try {
				const errors: string[] = [];
				for (const [field, messages] of Object.entries(err.error.errors)) {
					if (Array.isArray(messages)) {
						errors.push(...messages);
					} else {
						errors.push(String(messages));
					}
				}
				if (errors.length > 0) {
					return errors.join('; ');
				}
			} catch (e) {
				console.error('Error parsing validation errors:', e);
			}
		}

		// Try other common error formats
		if (err.error?.message) {
			return err.error.message;
		}
		if (err.error?.title) {
			return err.error.title;
		}
		if (err.error?.detail) {
			return err.error.detail;
		}
		if (err.message) {
			return err.message;
		}

		// If all else fails, stringify the error object
		if (err.error) {
			try {
				return JSON.stringify(err.error);
			} catch (e) {
				return 'Unknown error occurred';
			}
		}

		return null;
	}
}

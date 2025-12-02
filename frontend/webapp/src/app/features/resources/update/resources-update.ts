import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { ResourcesService } from '../../../core/services/resources.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { PhysicalResourceDto } from '../../../api/models/physical-resource-dto';

@Component({
	selector: 'app-resources-update',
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
		MatChipsModule,
		MatSelectModule
	],
	templateUrl: './resources-update.html',
	styleUrls: ['./resources-update.scss']
})
export class ResourcesUpdate {
	private fb = inject(FormBuilder);
	private api = inject(ResourcesService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	resourceLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	qualificationInput = signal('');
	weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
	statusOptions = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];

	updateForm = this.fb.group({
		code: ['', [Validators.required]],
		description: ['', [Validators.maxLength(250)]],
		type: [''],
		containersPerHour: [null as number | null],
		containersPerTrip: [null as number | null],
		avgSpeedPerHour: [null as number | null],
		assignedArea: [''],
		status: [''],
		setupTimeMinutes: [0, [Validators.min(0)]],
		statusChangeReason: [''],
		requiredQualifications: this.fb.array<string>([]),
		operationalWindows: this.fb.array([])
	});

	get qualifications(): FormArray {
		return this.updateForm.get('requiredQualifications') as FormArray;
	}

	get operationalWindows(): FormArray {
		return this.updateForm.get('operationalWindows') as FormArray;
	}

	addQualification(): void {
		const value = this.qualificationInput().trim();
		if (value && !this.qualifications.value.includes(value)) {
			this.qualifications.push(this.fb.control(value));
			this.qualificationInput.set('');
		}
	}

	removeQualification(index: number): void {
		this.qualifications.removeAt(index);
	}

	addOperationalWindow(): void {
		const windowGroup = this.fb.group({
			day: ['', Validators.required],
			startTime: ['', Validators.required],
			endTime: ['', Validators.required]
		});
		this.operationalWindows.push(windowGroup);
	}

	removeOperationalWindow(index: number): void {
		this.operationalWindows.removeAt(index);
	}

	onFetchData(): void {
		if (this.updateForm.get('code')?.invalid) {
			return;
		}
		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.resourceLoaded.set(false);
		const code = this.updateForm.value.code!;
		this.api.searchPhysicalResources({ code }).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: PhysicalResourceDto[]) => {
				if (data && data.length > 0) {
					const resource = data[0];
					this.updateForm.patchValue({
						description: resource.description ?? '',
						type: resource.type ?? '',
						containersPerHour: resource.containersPerHour ?? null,
						containersPerTrip: resource.containersPerTrip ?? null,
						avgSpeedPerHour: resource.avgSpeedPerHour ?? null,
						assignedArea: resource.assignedArea ?? '',
						status: resource.status ? resource.status.toUpperCase() : '',
						setupTimeMinutes: resource.setupTimeMinutes ?? 0,
						statusChangeReason: ''
					});
					this.qualifications.clear();
					if (resource.requiredStaff) {
						Object.keys(resource.requiredStaff).forEach(q => {
							this.qualifications.push(this.fb.control(q));
						});
					}

					this.operationalWindows.clear();
					if (resource.operationalWindows) {
						resource.operationalWindows.forEach(w => {
							this.operationalWindows.push(this.fb.group({
								day: [w.day, Validators.required],
								startTime: [w.startTime, Validators.required],
								endTime: [w.endTime, Validators.required]
							}));
						});
					}

					this.updateForm.get('code')?.disable();
					this.resourceLoaded.set(true);
				} else {
					this.errorMessage.set(this.t.translate('resource_not_found'));
				}
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.resourceLoaded.set(false);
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
		const code = formValue.code!;

		// Convert qualifications array to dictionary { "qual": 1 }
		const requiredStaff: { [key: string]: number } = {};
		if (this.qualifications.value.length > 0) {
			this.qualifications.value.forEach((q: string) => {
				requiredStaff[q] = 1;
			});
		}

		const body: any = {
			requiredStaff: Object.keys(requiredStaff).length > 0 ? requiredStaff : null,
			operationalWindows: this.operationalWindows.value.length > 0 ?
				this.operationalWindows.value.map((w: any) => ({
					Day: w.day,
					StartTime: w.startTime,
					EndTime: w.endTime
				})) : null
		};
		if (formValue.description) body.description = formValue.description;
		if (formValue.type) body.type = formValue.type;
		if (formValue.containersPerHour !== null) body.containersPerHour = formValue.containersPerHour;
		if (formValue.containersPerTrip !== null) body.containersPerTrip = formValue.containersPerTrip;
		if (formValue.avgSpeedPerHour !== null) body.avgSpeedPerHour = formValue.avgSpeedPerHour;
		if (formValue.assignedArea) body.assignedArea = formValue.assignedArea;
		if (formValue.status) body.status = formValue.status;
		if (formValue.setupTimeMinutes !== null) body.setupTimeMinutes = formValue.setupTimeMinutes;
		if (formValue.statusChangeReason) body.statusChangeReason = formValue.statusChangeReason;

		this.api.updatePhysicalResource({ code, body }).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_resource'));
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_updating'));
				this.successMessage.set(null);
			}
		});
	}

	onClear(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.resourceLoaded.set(false);
		this.updateForm.reset({
			code: '',
			description: '',
			type: '',
			containersPerHour: null,
			containersPerTrip: null,
			avgSpeedPerHour: null,
			assignedArea: '',
			status: '',
			setupTimeMinutes: 0
		});
		this.qualifications.clear();
		this.operationalWindows.clear();
		this.qualificationInput.set('');
		this.updateForm.get('code')?.enable();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error?.error) {
			return err.error.error;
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




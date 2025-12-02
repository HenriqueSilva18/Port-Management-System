import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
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

@Component({
	selector: 'app-resources-create',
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
	templateUrl: './resources-create.html',
	styleUrls: ['./resources-create.scss']
})
export class ResourcesCreate {
	private fb = inject(FormBuilder);
	private api = inject(ResourcesService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	qualificationInput = signal('');
	weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
	statusOptions = ['ACTIVE', 'INACTIVE'];

	createForm = this.fb.group({
		description: ['', [Validators.required, Validators.maxLength(250)]],
		type: ['', [Validators.required]],
		containersPerHour: [null as number | null],
		containersPerTrip: [null as number | null],
		avgSpeedPerHour: [null as number | null],
		assignedArea: [''],
		status: [''],
		setupTimeMinutes: [0, [Validators.required, Validators.min(0)]],
		requiredQualifications: this.fb.array<string>([]),
		operationalWindows: this.fb.array([])
	});

	get qualifications(): FormArray {
		return this.createForm.get('requiredQualifications') as FormArray;
	}

	get operationalWindows(): FormArray {
		return this.createForm.get('operationalWindows') as FormArray;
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

	onSubmit(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.createForm.invalid) {
			this.errorMessage.set(this.t.translate('form_invalid'));
			return;
		}
		this.loading.set(true);
		const formValue = this.createForm.value;

		// Convert qualifications array to dictionary { "qual": 1 }
		const requiredStaff: { [key: string]: number } = {};
		if (this.qualifications.value.length > 0) {
			this.qualifications.value.forEach((q: string) => {
				requiredStaff[q] = 1;
			});
		}

		const body: any = {
			description: formValue.description!,
			type: formValue.type!,
			setupTimeMinutes: formValue.setupTimeMinutes!,
			requiredStaff: Object.keys(requiredStaff).length > 0 ? requiredStaff : null,
			operationalWindows: this.operationalWindows.value.length > 0 ?
				this.operationalWindows.value.map((w: any) => ({
					Day: w.day,
					StartTime: w.startTime,
					EndTime: w.endTime
				})) : null
		};
		if (formValue.containersPerHour) body.containersPerHour = formValue.containersPerHour;
		if (formValue.containersPerTrip) body.containersPerTrip = formValue.containersPerTrip;
		if (formValue.avgSpeedPerHour) body.avgSpeedPerHour = formValue.avgSpeedPerHour;
		if (formValue.assignedArea) body.assignedArea = formValue.assignedArea;
		if (formValue.status) body.status = formValue.status;

		this.api.createPhysicalResource({ body }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_creating_resource'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.resetForm();
			},
			error: (err: any) => {
				console.error('Erro ao criar recurso físico:', err);
				let processedMessage = this.t.translate('error_creating');
				if (err.error?.error) {
					processedMessage = err.error.error;
				} else if (err.error && typeof err.error === 'string') {
					processedMessage = err.error;
				}
				this.errorMessage.set(processedMessage);
				this.successMessage.set(null);
			}
		});
	}

	onClear(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.formDirective) {
			this.formDirective.resetForm();
		}
		this.resetForm();
	}

	private resetForm(): void {
		this.createForm.reset({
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
	}
}




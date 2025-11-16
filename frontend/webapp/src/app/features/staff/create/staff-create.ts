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
import { StaffService } from '../../../core/services/staff.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-staff-create',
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
		MatChipsModule
	],
	templateUrl: './staff-create.html',
	styleUrls: ['./staff-create.scss']
})
export class StaffCreate {
	private fb = inject(FormBuilder);
	private api = inject(StaffService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	qualificationInput = signal('');

	createForm = this.fb.group({
		mecanographicNumber: ['', [Validators.required, Validators.maxLength(50)]],
		name: ['', [Validators.required, Validators.maxLength(150)]],
		email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
		phone: ['', [Validators.required, Validators.maxLength(50)]],
		currentStatus: ['', [Validators.required]],
		qualifications: this.fb.array<string>([])
	});

	get qualifications(): FormArray {
		return this.createForm.get('qualifications') as FormArray;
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

	onSubmit(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.createForm.invalid) {
			this.errorMessage.set(this.t.t('form_invalid'));
			return;
		}
		this.loading.set(true);
		const formValue = this.createForm.value;
		const body: any = {
			mecanographicNumber: formValue.mecanographicNumber!,
			name: formValue.name!,
			email: formValue.email!,
			phone: formValue.phone!,
			currentStatus: formValue.currentStatus!,
			qualifications: this.qualifications.value.map((code: string) => ({ code }))
		};

		this.api.createStaffMember({ body }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_staff'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.resetForm();
			},
			error: (err: any) => {
				console.error('Erro ao criar membro do staff:', err);
				let processedMessage = this.t.t('error_creating');
				if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
					processedMessage = err.error.Errors[0];
				} else if (err.error?.Message) {
					processedMessage = err.error.Message;
				} else if (err.error && typeof err.error === 'string') {
					processedMessage = err.error;
				} else if (err.message) {
					processedMessage = err.message;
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
			mecanographicNumber: '',
			name: '',
			email: '',
			phone: '',
			currentStatus: ''
		});
		this.qualifications.clear();
		this.qualificationInput.set('');
	}
}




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
import { StaffService } from '../../../core/services/staff.service';
import { TranslationService } from '../../../core/translation.service';
import { StaffMemberDto } from '../../../api/models/staff-member-dto';

@Component({
	selector: 'app-staff-update',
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
	templateUrl: './staff-update.html',
	styleUrls: ['./staff-update.scss']
})
export class StaffUpdate {
	private fb = inject(FormBuilder);
	private api = inject(StaffService);
	t = inject(TranslationService);
	private router = inject(Router);

	staffLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	updateForm = this.fb.group({
		mecanographicNumber: ['', [Validators.required]],
		name: ['', [Validators.maxLength(150)]],
		email: ['', [Validators.email, Validators.maxLength(150)]],
		phone: ['', [Validators.maxLength(50)]],
		currentStatus: ['']
	});

	onFetchData(): void {
		if (this.updateForm.get('mecanographicNumber')?.invalid) {
			return;
		}
		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.staffLoaded.set(false);
		const number = this.updateForm.value.mecanographicNumber!;
		this.api.getStaffMemberByNumber({ mecanographicNumber: number }).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: StaffMemberDto) => {
				this.updateForm.patchValue({
					name: data.name ?? '',
					email: data.email ?? '',
					phone: data.phone ?? '',
					currentStatus: data.currentStatus ?? ''
				});
				this.updateForm.get('mecanographicNumber')?.disable();
				this.staffLoaded.set(true);
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.staffLoaded.set(false);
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
		const number = formValue.mecanographicNumber!;
		const body: any = {};
		if (formValue.name) body.name = formValue.name;
		if (formValue.email) body.email = formValue.email;
		if (formValue.phone) body.phone = formValue.phone;
		if (formValue.currentStatus) body.currentStatus = formValue.currentStatus;

		this.api.updateStaffMember({ mecanographicNumber: number, body }).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_updating_staff'));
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
		this.staffLoaded.set(false);
		this.updateForm.reset({
			mecanographicNumber: '',
			name: '',
			email: '',
			phone: '',
			currentStatus: ''
		});
		this.updateForm.get('mecanographicNumber')?.enable();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
			return err.error.Errors[0];
		}
		if (err.error?.Message) {
			return err.error.Message;
		}
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}
		if (err.message) {
			return err.message;
		}
		if (err.statusText) {
			return `${err.status} ${err.statusText}`;
		}
		return this.t.t(defaultKey);
	}
}




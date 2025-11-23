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
import { QualificationsService } from '../../../core/services/qualifications.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { QualificationDto } from '../../../api/models/qualification-dto';

@Component({
	selector: 'app-qualifications-update',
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
	templateUrl: './qualifications-update.html',
	styleUrls: ['./qualifications-update.scss']
})
export class QualificationsUpdate {
	private fb = inject(FormBuilder);
	private api = inject(QualificationsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	qualificationLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	updateForm = this.fb.group({
		code: ['', [Validators.required, Validators.maxLength(50)]],
		name: ['', [Validators.required, Validators.maxLength(100)]]
	});

	onFetchData(): void {
		if (this.updateForm.get('code')?.invalid) {
			return;
		}

		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.qualificationLoaded.set(false);

		const code = this.updateForm.value.code!;

		this.api.getQualifications({ code }).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: QualificationDto[]) => {
				if (data && data.length > 0) {
					const qualification = data[0];
					this.updateForm.patchValue({
						code: qualification.code ?? '',
						name: qualification.name ?? ''
					});
					this.updateForm.get('code')?.disable();
					this.qualificationLoaded.set(true);
				} else {
					this.errorMessage.set(this.t.translate('error_fetching_qualification'));
					this.qualificationLoaded.set(false);
				}
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.qualificationLoaded.set(false);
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
		const body = { name: formValue.name! };

		this.api.updateQualification({ code, body }).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_qualification'));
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
		this.qualificationLoaded.set(false);

		this.updateForm.reset({
			code: '',
			name: ''
		});

		this.updateForm.get('code')?.enable();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}
		if (err.statusText) {
			return `${err.status} ${err.statusText}`;
		}
		return this.t.translate(defaultKey);
	}
}

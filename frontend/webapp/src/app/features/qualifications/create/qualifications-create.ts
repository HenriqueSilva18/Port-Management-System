import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { QualificationsService } from '../../../core/services/qualifications.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-qualifications-create',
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
	templateUrl: './qualifications-create.html',
	styleUrls: ['./qualifications-create.scss']
})
export class QualificationsCreate {
	private fb = inject(FormBuilder);
	private api = inject(QualificationsService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		code: ['', [Validators.required, Validators.maxLength(50)]],
		name: ['', [Validators.required, Validators.maxLength(100)]]
	});

	onSubmit(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.createForm.invalid) {
			this.errorMessage.set(this.t.t('form_invalid'));
			return;
		}
		this.loading.set(true);
		const body = { name: this.createForm.value.name! };
		this.api.createQualification({ body }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_qualification'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.createForm.reset({ code: '', name: '' });
			},
			error: (err: any) => {
				console.error('Erro ao criar qualificação:', err);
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

	onFieldFocus(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
	}

	onClear(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.formDirective) {
			this.formDirective.resetForm();
		}
		this.createForm.reset({ code: '', name: '' });
	}
}



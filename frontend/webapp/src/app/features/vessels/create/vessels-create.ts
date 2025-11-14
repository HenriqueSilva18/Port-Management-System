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
import { VesselsService } from '../../../core/services/vessels.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-vessels-create',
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
	templateUrl: './vessels-create.html',
	styleUrls: ['./vessels-create.scss']
})
export class VesselsCreate {
	private fb = inject(FormBuilder);
	private api = inject(VesselsService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		imo: ['', [Validators.required, Validators.pattern(/^\d{7}$/)]],
		name: ['', [Validators.required, Validators.maxLength(100)]],
		owner: ['', [Validators.required, Validators.maxLength(100)]],
		vesselTypeName: ['', [Validators.required, Validators.maxLength(50)]]
	});

	onSubmit(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.createForm.invalid) {
			this.errorMessage.set(this.t.t('form_invalid'));
			return;
		}
		this.loading.set(true);
		const body = {
			imo: this.createForm.value.imo!,
			name: this.createForm.value.name!,
			owner: this.createForm.value.owner!,
			vesselTypeName: this.createForm.value.vesselTypeName!
		};
		this.api.createVesselRecord(body).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_vessel'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.createForm.reset({
					imo: '',
					name: '',
					owner: '',
					vesselTypeName: ''
				});
			},
			error: (err: any) => {
				console.error('Erro ao criar navio:', err);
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
		this.createForm.reset({
			imo: '',
			name: '',
			owner: '',
			vesselTypeName: ''
		});
	}
}




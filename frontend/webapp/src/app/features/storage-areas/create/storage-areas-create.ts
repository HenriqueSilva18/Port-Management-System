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
import { StorageAreasService } from '../../../core/services/storage-areas.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-storage-areas-create',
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
	templateUrl: './storage-areas-create.html',
	styleUrls: ['./storage-areas-create.scss']
})
export class StorageAreasCreate {
	private fb = inject(FormBuilder);
	private api = inject(StorageAreasService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		name: ['', [Validators.required, Validators.maxLength(100)]],
		location: ['', [Validators.required, Validators.maxLength(100)]],
		type: ['', [Validators.required]],
		maximumCapacityTEUs: [0, [Validators.required, Validators.min(1)]],
		currentOccupancyTEUs: [0, [Validators.required, Validators.min(0)]]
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
			name: this.createForm.value.name!,
			location: this.createForm.value.location!,
			type: this.createForm.value.type!,
			maximumCapacityTEUs: this.createForm.value.maximumCapacityTEUs!,
			currentOccupancyTEUs: this.createForm.value.currentOccupancyTEUs!
		};
		this.api.createStorageArea({ body }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_storage_area'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.createForm.reset({
					name: '',
					location: '',
					type: '',
					maximumCapacityTEUs: 0,
					currentOccupancyTEUs: 0
				});
			},
			error: (err: any) => {
				console.error('Erro ao criar área de armazenamento:', err);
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
			name: '',
			location: '',
			type: '',
			maximumCapacityTEUs: 0,
			currentOccupancyTEUs: 0
		});
	}
}




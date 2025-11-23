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
import { StorageAreasService } from '../../../core/services/storage-areas.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
	selector: 'app-storage-areas-update',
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
	templateUrl: './storage-areas-update.html',
	styleUrls: ['./storage-areas-update.scss']
})
export class StorageAreasUpdate {
	private fb = inject(FormBuilder);
	private api = inject(StorageAreasService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	storageAreaLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	updateForm = this.fb.group({
		id: ['', [Validators.required]],
		name: ['', [Validators.required, Validators.maxLength(100)]],
		location: ['', [Validators.required, Validators.maxLength(100)]],
		type: ['', [Validators.required]],
		maximumCapacityTEUs: [0, [Validators.required, Validators.min(1)]],
		currentOccupancyTEUs: [0, [Validators.required, Validators.min(0)]]
	});

	onFetchData(): void {
		if (this.updateForm.get('id')?.invalid) {
			return;
		}
		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.storageAreaLoaded.set(false);
		const id = this.updateForm.value.id!;
		this.api.getStorageAreaById({ id }).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: any) => {
				this.updateForm.patchValue({
					name: data.name ?? '',
					location: data.location ?? '',
					type: data.type ?? '',
					maximumCapacityTEUs: data.maximumCapacityTEUs ?? 0,
					currentOccupancyTEUs: data.currentOccupancyTEUs ?? 0
				});
				this.updateForm.get('id')?.disable();
				this.storageAreaLoaded.set(true);
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.storageAreaLoaded.set(false);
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
		const id = formValue.id!;
		const body = {
			name: formValue.name!,
			location: formValue.location!,
			type: formValue.type!,
			maximumCapacityTEUs: formValue.maximumCapacityTEUs!,
			currentOccupancyTEUs: formValue.currentOccupancyTEUs!
		};
		this.api.updateStorageArea({ id, body }).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_storage_area'));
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
		this.storageAreaLoaded.set(false);
		this.updateForm.reset({
			id: '',
			name: '',
			location: '',
			type: '',
			maximumCapacityTEUs: 0,
			currentOccupancyTEUs: 0
		});
		this.updateForm.get('id')?.enable();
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




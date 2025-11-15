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
import { VesselsService } from '../../../core/services/vessels.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { VesselRecordDto } from '../../../api/models/vessel-record-dto';

@Component({
	selector: 'app-vessels-update',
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
	templateUrl: './vessels-update.html',
	styleUrls: ['./vessels-update.scss']
})
export class VesselsUpdate {
	private fb = inject(FormBuilder);
	private api = inject(VesselsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	vesselLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	updateForm = this.fb.group({
		imo: ['', [Validators.required, Validators.pattern(/^\d{7}$/)]],
		name: ['', [Validators.maxLength(100)]],
		owner: ['', [Validators.maxLength(100)]],
		vesselTypeName: ['', [Validators.maxLength(50)]]
	});

	onFetchData(): void {
		if (this.updateForm.get('imo')?.invalid) {
			return;
		}
		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.vesselLoaded.set(false);
		const imo = this.updateForm.value.imo!;
		this.api.getVesselRecordByImo(imo).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: VesselRecordDto) => {
				this.updateForm.patchValue({
					name: data.name ?? '',
					owner: data.owner ?? '',
					vesselTypeName: data.vesselTypeName ?? ''
				});
				this.updateForm.get('imo')?.disable();
				this.vesselLoaded.set(true);
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.vesselLoaded.set(false);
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
		const imo = formValue.imo!;
		const body: any = {
			imo: imo
		};
		if (formValue.name) body.name = formValue.name;
		if (formValue.owner) body.owner = formValue.owner;
		if (formValue.vesselTypeName) body.vesselTypeName = formValue.vesselTypeName;

		this.api.updateVesselRecord(imo, body).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_vessel'));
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
		this.vesselLoaded.set(false);
		this.updateForm.reset({
			imo: '',
			name: '',
			owner: '',
			vesselTypeName: ''
		});
		this.updateForm.get('imo')?.enable();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
			return err.error.Errors[0];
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




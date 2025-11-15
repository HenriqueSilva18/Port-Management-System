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
import { OrganizationsService } from '../../../core/services/organizations.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { OrganizationDto } from '../../../api/models/organization-dto';

@Component({
	selector: 'app-organizations-update',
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
	templateUrl: './organizations-update.html',
	styleUrls: ['./organizations-update.scss']
})
export class OrganizationsUpdate {
	private fb = inject(FormBuilder);
	private api = inject(OrganizationsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	organizationLoaded = signal(false);
	loadingFetch = signal(false);
	loadingUpdate = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	updateForm = this.fb.group({
		id: ['', [Validators.required, Validators.pattern(/^ORG.*/)]],
		legalName: ['', [Validators.required, Validators.maxLength(100)]],
		alternativeName: ['', [Validators.required, Validators.maxLength(100)]],
		taxNumber: ['', [Validators.required]],
		street: ['', [Validators.required, Validators.maxLength(100)]],
		city: ['', [Validators.required, Validators.maxLength(50)]],
		postalCode: ['', [Validators.required, Validators.maxLength(20)]],
		country: ['', [Validators.required, Validators.maxLength(50)]]
	});

	onFetchData(): void {
		if (this.updateForm.get('id')?.invalid) {
			return;
		}

		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.organizationLoaded.set(false);

		const id = this.updateForm.value.id!;

		this.api.getOrganizationById({ id }).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: OrganizationDto) => {
				this.updateForm.patchValue({
					id: data.id ?? '',
					legalName: data.legalName ?? '',
					alternativeName: data.alternativeName ?? '',
					taxNumber: data.taxNumber ?? '',
					street: data.street ?? '',
					city: data.city ?? '',
					postalCode: data.postalCode ?? '',
					country: data.country ?? ''
				});
				this.updateForm.get('id')?.disable();
				this.organizationLoaded.set(true);
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.organizationLoaded.set(false);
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

		const body: OrganizationDto = {
			id: id,
			legalName: formValue.legalName!,
			alternativeName: formValue.alternativeName!,
			taxNumber: formValue.taxNumber!,
			street: formValue.street!,
			city: formValue.city!,
			postalCode: formValue.postalCode!,
			country: formValue.country!
		};

		this.api.updateOrganization({ id, body }).pipe(
			finalize(() => this.loadingUpdate.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_organization'));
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
		this.organizationLoaded.set(false);

		this.updateForm.reset({
			id: '',
			legalName: '',
			alternativeName: '',
			taxNumber: '',
			street: '',
			city: '',
			postalCode: '',
			country: ''
		});

		this.updateForm.get('id')?.enable();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error && Array.isArray(err.error) && err.error.length > 0) {
			return err.error[0];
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



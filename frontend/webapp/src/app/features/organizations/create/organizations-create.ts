import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators, FormGroupDirective, FormGroup } from '@angular/forms';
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
import { RepresentativeDto } from '../../../api/models/representative-dto';
import { OrganizationInputDTO } from '../../../api/models/organization-input-dto';

@Component({
	selector: 'app-organizations-create',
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
	templateUrl: './organizations-create.html',
	styleUrls: ['./organizations-create.scss']
})
export class OrganizationsCreate {
	private fb = inject(FormBuilder);
	private api = inject(OrganizationsService);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	private router = inject(Router);

	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		legalName: ['', [Validators.required, Validators.maxLength(100)]],
		alternativeName: ['', [Validators.required, Validators.maxLength(100)]],
		taxNumber: ['', [Validators.required]],
		street: ['', [Validators.required, Validators.maxLength(100)]],
		city: ['', [Validators.required, Validators.maxLength(50)]],
		postalCode: ['', [Validators.required, Validators.maxLength(20)]],
		country: ['', [Validators.required, Validators.maxLength(50)]],
		representatives: this.fb.array([
			this.createRepresentativeFormGroup()
		], [Validators.required, Validators.minLength(1)])
	});

	get representatives(): FormArray {
		return this.createForm.get('representatives') as FormArray;
	}

	createRepresentativeFormGroup(): FormGroup {
		return this.fb.group({
			name: ['', [Validators.required, Validators.maxLength(100)]],
			citizenId: ['', [Validators.required]],
			nationality: ['', [Validators.required]],
			email: ['', [Validators.required, Validators.email]],
			phone: ['', [Validators.required]]
		});
	}

	addRepresentative(): void {
		this.representatives.push(this.createRepresentativeFormGroup());
	}

	removeRepresentative(index: number): void {
		if (this.representatives.length > 1) {
			this.representatives.removeAt(index);
		}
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
		const representatives: RepresentativeDto[] = this.representatives.controls.map(ctrl => ({
			name: ctrl.get('name')?.value,
			citizenId: ctrl.get('citizenId')?.value,
			nationality: ctrl.get('nationality')?.value,
			email: ctrl.get('email')?.value,
			phone: ctrl.get('phone')?.value
		}));

		const body: OrganizationDto = {
			legalName: formValue.legalName!,
			alternativeName: formValue.alternativeName!,
			taxNumber: formValue.taxNumber!,
			street: formValue.street!,
			city: formValue.city!,
			postalCode: formValue.postalCode!,
			country: formValue.country!,
			representatives: representatives
		};

		this.api.createOrganization({ body }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_creating_organization'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.resetForm();
			},
			error: (err: any) => {
				console.error('Erro ao criar organização:', err);
				let processedMessage = this.t.translate('error_creating');
				if (err.error && Array.isArray(err.error) && err.error.length > 0) {
					processedMessage = err.error[0];
				} else if (err.error && typeof err.error === 'string') {
					processedMessage = err.error;
				}
				this.errorMessage.set(processedMessage);
				this.successMessage.set(null);
			}
		});
	}

	onFieldFocus(controlName: string): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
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
			legalName: '',
			alternativeName: '',
			taxNumber: '',
			street: '',
			city: '',
			postalCode: '',
			country: ''
		});
		this.representatives.clear();
		this.representatives.push(this.createRepresentativeFormGroup());
	}
}



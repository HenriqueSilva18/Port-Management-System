import { Component, inject, signal, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective, FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { CreateDockUseCase } from '@app/application/use-cases/dock/create-dock.use-case';
import { ValidationError } from '@app/domain/errors/validation.error';
import { ApiConfiguration } from '../../../api/api-configuration';

@Component({
	selector: 'app-docks-create',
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
		MatSelectModule
	],
	templateUrl: './docks-create.html',
	styleUrls: ['./docks-create.scss']
})
export class DocksCreate implements OnInit {
	private fb = inject(FormBuilder);
	private createDockUseCase = inject(CreateDockUseCase);
	private http = inject(HttpClient);
	private config = inject(ApiConfiguration);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	vesselTypesList = signal<any[]>([]);
	loadingVesselTypes = signal(false);

	createForm = this.fb.group({
		name: ['', [Validators.required, Validators.maxLength(50)]],
		location: ['', [Validators.required]],
		width: [0, [Validators.required, Validators.min(0.1)]],
		height: [0, [Validators.required, Validators.min(0.1)]],
		depth: [0, [Validators.required, Validators.min(0.1)]],
		allowedVesselTypeNames: [[] as string[], [Validators.required, Validators.minLength(1)]]
	});

	ngOnInit(): void {
		this.loadingVesselTypes.set(true);
		this.http.get<any[]>(`${this.config.rootUrl}/api/VesselType`).pipe(
			finalize(() => this.loadingVesselTypes.set(false))
		).subscribe({
			next: (vesselTypes) => {
				this.vesselTypesList.set(vesselTypes);
			},
			error: (err) => {
				console.error('Error loading vessel types:', err);
				this.errorMessage.set(this.t.translate('error_fetching'));
			}
		});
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

		try {
			// Create value objects with default coordinates (0,0,0)
			const coordinates = new Coordinates(0, 0, 0);

			const dimensions = new Dimensions(
				formValue.width!,
				formValue.height!,
				formValue.depth!
			);

			// Find selected vessel types - create VesselType objects from the loaded list
			const selectedVesselTypes = this.vesselTypesList()
				.filter(vt => formValue.allowedVesselTypeNames!.includes(vt.name))
				.map(vt => ({
					name: vt.name,
					description: vt.description,
					capacityTEUs: vt.capacityTEUs,
					maxBays: vt.maxBays,
					maxRows: vt.maxRows,
					maxTier: vt.maxTier
				}));

			// Execute use case without ID (backend will generate it)
			this.createDockUseCase.execute({
				id: '',
				name: formValue.name!,
				location: formValue.location!,
				coordinates,
				dimensions,
				allowedVesselTypes: selectedVesselTypes as any
			}).pipe(
				finalize(() => this.loading.set(false))
			).subscribe({
				next: () => {
					this.successMessage.set(this.t.translate('success_creating_dock'));
					if (this.formDirective) {
						this.formDirective.resetForm();
					}
					this.resetForm();
				},
				error: (err: any) => {
					if (err instanceof ValidationError) {
						this.errorMessage.set(err.message);
					} else {
						this.errorMessage.set(this.getApiErrorMessage(err, 'error_creating_dock'));
					}
					this.successMessage.set(null);
				}
			});
		} catch (err: any) {
			this.loading.set(false);
			if (err instanceof ValidationError || err instanceof Error) {
				this.errorMessage.set(err.message);
			} else {
				this.errorMessage.set(this.t.translate('error_creating_dock'));
			}
			this.successMessage.set(null);
		}
	}

	private resetForm(): void {
		this.createForm.reset({
			name: '',
			location: '',
			width: 0,
			height: 0,
			depth: 0,
			allowedVesselTypeNames: []
		});
	}

	onFieldFocus(controlName: string): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);

		const numericFields = ['width', 'height', 'depth'];
		if (numericFields.includes(controlName)) {
			const control = this.createForm.get(controlName);
			if (control && control.value === 0) {
				control.setValue(null);
			}
		}
	}

	onBlur(controlName: 'width' | 'height' | 'depth'): void {
		const control = this.createForm.get(controlName);
		if (control && control.value === null) {
			control.setValue(0);
		}
	}

	onClear(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.formDirective) {
			this.formDirective.resetForm();
		}
		this.resetForm();
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error && Array.isArray(err.error) && err.error.length > 0) {
			return err.error.join(', ');
		}
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}
		return this.t.translate(defaultKey);
	}
}

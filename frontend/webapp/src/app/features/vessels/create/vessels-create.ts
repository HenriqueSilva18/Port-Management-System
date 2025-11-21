import { Component, inject, signal, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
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
import { VesselsService } from '../../../core/services/vessels.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from '../../../api/api-configuration';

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
		MatProgressSpinnerModule,
		MatSelectModule
	],
	templateUrl: './vessels-create.html',
	styleUrls: ['./vessels-create.scss']
})
export class VesselsCreate implements OnInit {
	private fb = inject(FormBuilder);
	private api = inject(VesselsService);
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
		imo: ['', [Validators.required, Validators.pattern(/^IMO\d{7}$/)]],
		name: ['', [Validators.required, Validators.maxLength(100)]],
		owner: ['', [Validators.required, Validators.maxLength(100)]],
		vesselTypeName: ['', [Validators.required]]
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
				this.successMessage.set(this.t.translate('success_creating_vessel'));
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
				console.error('Error creating vessel:', err);
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_creating'));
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
		this.createForm.reset({
			imo: '',
			name: '',
			owner: '',
			vesselTypeName: ''
		});
	}

	private getApiErrorMessage(err: any, defaultKey: string): string {
		if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
			return err.error.Errors.join(', ');
		}
		if (err.error?.Message) {
			return err.error.Message;
		}
		if (err.error && Array.isArray(err.error) && err.error.length > 0) {
			return err.error.join(', ');
		}
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}
		return this.t.translate(defaultKey);
	}
}




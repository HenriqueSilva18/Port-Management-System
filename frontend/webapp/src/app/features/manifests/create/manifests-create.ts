import { Component, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormArray, ReactiveFormsModule, Validators, FormGroupDirective } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ApiService } from '../../../core/api.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-manifests-create',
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
	templateUrl: './manifests-create.html',
	styleUrls: ['./manifests-create.scss']
})
export class ManifestsCreate {
	private fb = inject(FormBuilder);
	private api = inject(ApiService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		notificationId: ['', [Validators.required]],
		operationType: ['', [Validators.required]],
		description: ['', [Validators.maxLength(250)]],
		manifestEntries: this.fb.array([
			this.createEntryFormGroup()
		])
	});

	get manifestEntries(): FormArray {
		return this.createForm.get('manifestEntries') as FormArray;
	}

	createEntryFormGroup() {
		return this.fb.group({
			bay: [null as number | null, [Validators.required, Validators.min(1)]],
			row: [null as number | null, [Validators.required, Validators.min(1)]],
			tier: [null as number | null, [Validators.required, Validators.min(1)]],
			cargoType: ['', [Validators.required]],
			containerISO: [''],
			description: ['']
		});
	}

	addEntry(): void {
		this.manifestEntries.push(this.createEntryFormGroup());
	}

	removeEntry(index: number): void {
		if (this.manifestEntries.length > 1) {
			this.manifestEntries.removeAt(index);
		}
	}

	onSubmit(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		if (this.createForm.invalid) {
			this.errorMessage.set(this.t.t('form_invalid'));
			return;
		}
		this.loading.set(true);
		const formValue = this.createForm.value;
		const entries = this.manifestEntries.controls.map(ctrl => ({
			bay: ctrl.get('bay')?.value,
			row: ctrl.get('row')?.value,
			tier: ctrl.get('tier')?.value,
			cargoType: ctrl.get('cargoType')?.value,
			containerISO: ctrl.get('containerISO')?.value || null,
			description: ctrl.get('description')?.value || null
		}));

		const body: any = {
			notificationId: formValue.notificationId!,
			operationType: formValue.operationType!,
			manifestEntries: entries.length > 0 ? entries : null
		};
		if (formValue.description) body.description = formValue.description;

		this.api.createManifest(body).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_manifest'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.resetForm();
			},
			error: (err: any) => {
				console.error('Erro ao criar manifesto:', err);
				let processedMessage = this.t.t('error_creating');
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
			notificationId: '',
			operationType: '',
			description: ''
		});
		this.manifestEntries.clear();
		this.manifestEntries.push(this.createEntryFormGroup());
	}
}




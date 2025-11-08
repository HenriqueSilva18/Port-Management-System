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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ApiService } from '../../../core/api.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-notifications-create',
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
		MatSelectModule,
		MatDatepickerModule,
		MatNativeDateModule
	],
	templateUrl: './notifications-create.html',
	styleUrls: ['./notifications-create.scss']
})
export class NotificationsCreate {
	private fb = inject(FormBuilder);
	private api = inject(ApiService);
	t = inject(TranslationService);
	private router = inject(Router);
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;

	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	createForm = this.fb.group({
		representativeCitizenId: ['', [Validators.required]],
		vesselIMO: ['', [Validators.required, Validators.pattern(/^\d{7}$/)]],
		cargoVolume: [0, [Validators.required, Validators.min(1)]],
		specialRequirements: [''],
		expectedArrival: [null as Date | null, [Validators.required]],
		expectedDeparture: [null as Date | null, [Validators.required]],
		cargoType: ['', [Validators.required]],
		crewInfo: this.fb.group({
			captainName: ['', [Validators.required]],
			numCrewMembers: [0, [Validators.required, Validators.min(0)]],
			safetyOfficers: this.fb.array([
				this.createSafetyOfficerFormGroup()
			])
		}),
		manifests: this.fb.array([
			this.createManifestFormGroup()
		])
	});

	get manifests(): FormArray {
		return this.createForm.get('manifests') as FormArray;
	}

	createManifestFormGroup() {
		return this.fb.group({
			operationType: ['', [Validators.required]],
			description: [''],
			entries: this.fb.array([
				this.createEntryFormGroup()
			])
		});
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

	get crewInfoFormGroup() {
		return this.createForm.get('crewInfo') as any;
	}

	get safetyOfficers(): FormArray {
		return this.createForm.get('crewInfo')?.get('safetyOfficers') as FormArray;
	}

	createSafetyOfficerFormGroup() {
		return this.fb.group({
			name: ['', [Validators.required]],
			qualificationCode: ['', [Validators.required]]
		});
	}

	addSafetyOfficer(): void {
		this.safetyOfficers.push(this.createSafetyOfficerFormGroup());
	}

	removeSafetyOfficer(index: number): void {
		if (this.safetyOfficers.length > 1) {
			this.safetyOfficers.removeAt(index);
		}
	}

	getManifestEntries(manifestIndex: number): FormArray {
		return this.manifests.at(manifestIndex).get('entries') as FormArray;
	}

	addManifest(): void {
		this.manifests.push(this.createManifestFormGroup());
	}

	removeManifest(index: number): void {
		if (this.manifests.length > 1) {
			this.manifests.removeAt(index);
		}
	}

	addEntry(manifestIndex: number): void {
		this.getManifestEntries(manifestIndex).push(this.createEntryFormGroup());
	}

	removeEntry(manifestIndex: number, entryIndex: number): void {
		const entries = this.getManifestEntries(manifestIndex);
		if (entries.length > 1) {
			entries.removeAt(entryIndex);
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
		const manifests = this.manifests.controls.map(manifestCtrl => {
			const entries = (manifestCtrl.get('entries') as FormArray).controls.map(entryCtrl => ({
				bay: entryCtrl.get('bay')?.value,
				row: entryCtrl.get('row')?.value,
				tier: entryCtrl.get('tier')?.value,
				cargoType: entryCtrl.get('cargoType')?.value,
				containerISO: entryCtrl.get('containerISO')?.value || null,
				description: entryCtrl.get('description')?.value || null
			}));
			return {
				operationType: manifestCtrl.get('operationType')?.value,
				description: manifestCtrl.get('description')?.value || null,
				manifestEntries: entries.length > 0 ? entries : null
			};
		});

		const body: any = {
			representativeCitizenId: formValue.representativeCitizenId!,
			vesselIMO: formValue.vesselIMO!,
			cargoVolume: formValue.cargoVolume!,
			specialRequirements: formValue.specialRequirements || '',
			expectedArrival: formValue.expectedArrival!.toISOString(),
			expectedDeparture: formValue.expectedDeparture!.toISOString(),
			cargoType: formValue.cargoType!,
			crewInfo: {
				captainName: formValue.crewInfo!.captainName!,
				numCrewMembers: formValue.crewInfo!.numCrewMembers!,
				safetyOfficers: this.safetyOfficers.controls.map(soCtrl => ({
					name: soCtrl.get('name')?.value,
					qualificationCode: soCtrl.get('qualificationCode')?.value
				}))
			},
			manifests: manifests.length > 0 ? manifests : []
		};

		this.api.createNotification(body).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_creating_notification'));
				if (this.formDirective) {
					this.formDirective.resetForm();
				}
				this.resetForm();
			},
			error: (err: any) => {
				console.error('Erro ao criar notificação:', err);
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
			representativeCitizenId: '',
			vesselIMO: '',
			cargoVolume: 0,
			specialRequirements: '',
			expectedArrival: null,
			expectedDeparture: null,
			cargoType: '',
			crewInfo: {
				captainName: '',
				numCrewMembers: 0,
				safetyOfficers: []
			}
		});
		this.manifests.clear();
		this.manifests.push(this.createManifestFormGroup());
		this.safetyOfficers.clear();
		this.safetyOfficers.push(this.createSafetyOfficerFormGroup());
	}
}


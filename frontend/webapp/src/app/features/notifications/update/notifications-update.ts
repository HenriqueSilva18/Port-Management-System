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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ApiService } from '../../../core/api.service';
import { TranslationService } from '../../../core/translation.service';

@Component({
	selector: 'app-notifications-update',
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
		MatDatepickerModule,
		MatNativeDateModule
	],
	templateUrl: './notifications-update.html',
	styleUrls: ['./notifications-update.scss']
})
export class NotificationsUpdate {
	private fb = inject(FormBuilder);
	private api = inject(ApiService);
	t = inject(TranslationService);
	private router = inject(Router);

	notificationLoaded = signal(false);
	loadingFetch = signal(false);
	loadingAction = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	currentStatus = signal<string>('');

	updateForm = this.fb.group({
		id: ['', [Validators.required]],
		cargoVolume: [0, [Validators.min(1)]],
		specialRequirements: [''],
		expectedArrival: [null as Date | null],
		expectedDeparture: [null as Date | null]
	});

	actionForm = this.fb.group({
		officerId: [''],
		assignedDockId: [''],
		rejectionReason: ['']
	});

	onFetchData(): void {
		if (this.updateForm.get('id')?.invalid) {
			return;
		}
		this.loadingFetch.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.notificationLoaded.set(false);
		const id = this.updateForm.value.id!;
		this.api.getNotificationById(id).pipe(
			finalize(() => this.loadingFetch.set(false))
		).subscribe({
			next: (data: any) => {
				this.updateForm.patchValue({
					cargoVolume: data.cargoVolume ?? 0,
					specialRequirements: data.specialRequirements ?? '',
					expectedArrival: data.expectedArrival ? new Date(data.expectedArrival) : null,
					expectedDeparture: data.expectedDeparture ? new Date(data.expectedDeparture) : null
				});
				this.currentStatus.set(data.status || '');
				this.updateForm.get('id')?.disable();
				this.notificationLoaded.set(true);
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_fetching'));
				this.notificationLoaded.set(false);
			}
		});
	}

	onSubmitUpdate(): void {
		if (this.updateForm.invalid) {
			this.errorMessage.set(this.t.t('form_invalid'));
			return;
		}
		this.loadingAction.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		const formValue = this.updateForm.getRawValue();
		const id = formValue.id!;
		const body: any = {};
		if (formValue.cargoVolume) body.cargoVolume = formValue.cargoVolume;
		if (formValue.specialRequirements) body.specialRequirements = formValue.specialRequirements;
		if (formValue.expectedArrival) body.expectedArrival = formValue.expectedArrival.toISOString();
		if (formValue.expectedDeparture) body.expectedDeparture = formValue.expectedDeparture.toISOString();

		this.api.updateNotification(id, body).pipe(
			finalize(() => this.loadingAction.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_updating_notification'));
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_updating'));
				this.successMessage.set(null);
			}
		});
	}

	onSubmitAction(): void {
		this.loadingAction.set(true);
		this.errorMessage.set(null);
		this.successMessage.set(null);
		const id = this.updateForm.value.id!;
		const actionType = (document.querySelector('input[name="actionType"]:checked') as HTMLInputElement)?.value;

		if (!actionType) {
			this.errorMessage.set(this.t.t('select_action'));
			this.loadingAction.set(false);
			return;
		}

		let actionObservable;
		const actionFormValue = this.actionForm.value;

		switch (actionType) {
			case 'submit':
				actionObservable = this.api.submitNotification(id);
				break;
			case 'withdraw':
				actionObservable = this.api.withdrawNotification(id);
				break;
			case 'approve':
				if (!actionFormValue.officerId || !actionFormValue.assignedDockId) {
					this.errorMessage.set(this.t.t('officer_and_dock_required'));
					this.loadingAction.set(false);
					return;
				}
				actionObservable = this.api.approveNotification(id, actionFormValue.officerId!, actionFormValue.assignedDockId!);
				break;
			case 'reject':
				if (!actionFormValue.officerId || !actionFormValue.rejectionReason) {
					this.errorMessage.set(this.t.t('officer_and_reason_required'));
					this.loadingAction.set(false);
					return;
				}
				actionObservable = this.api.rejectNotification(id, actionFormValue.officerId!, actionFormValue.rejectionReason!);
				break;
			default:
				this.errorMessage.set(this.t.t('invalid_action'));
				this.loadingAction.set(false);
				return;
		}

		actionObservable.pipe(
			finalize(() => this.loadingAction.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.t('success_action_notification'));
				this.onFetchData();
			},
			error: (err: any) => {
				this.errorMessage.set(this.getApiErrorMessage(err, 'error_action'));
				this.successMessage.set(null);
			}
		});
	}

	onClear(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.notificationLoaded.set(false);
		this.currentStatus.set('');
		this.updateForm.reset({
			id: '',
			cargoVolume: 0,
			specialRequirements: '',
			expectedArrival: null,
			expectedDeparture: null
		});
		this.actionForm.reset({
			officerId: '',
			assignedDockId: '',
			rejectionReason: ''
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
		return this.t.t(defaultKey);
	}
}




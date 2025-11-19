import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';

// Core Services
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../../core/auth.service';

// Application Layer
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';
import { ApproveNotificationUseCase } from '@app/application/use-cases/notification/approve-notification.use-case';
import { RejectNotificationUseCase } from '@app/application/use-cases/notification/reject-notification.use-case';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';

// Domain Models
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';
import { Dock } from '@app/domain/models/dock/dock.entity';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
	selector: 'app-notifications-review',
	standalone: true,
	imports: [
		CommonModule,
		RouterLink,
		ReactiveFormsModule,
		MatCardModule,
		MatButtonModule,
		MatIconModule,
		MatTableModule,
		MatFormFieldModule,
		MatInputModule,
		MatSelectModule,
		MatProgressSpinnerModule,
		MatChipsModule,
		MatDialogModule
	],
	templateUrl: './notifications-review.html',
	styleUrls: ['./notifications-review.scss']
})
export class NotificationsReview implements OnInit {
	// --- Injections ---
	t = inject(TRANSLATION_SERVICE_TOKEN);
	auth = inject(AuthService);
	private listNotificationsUseCase = inject(ListNotificationsUseCase);
	private approveNotificationUseCase = inject(ApproveNotificationUseCase);
	private rejectNotificationUseCase = inject(RejectNotificationUseCase);
	private listDocksUseCase = inject(ListDocksUseCase);
	private dialog = inject(MatDialog);

	// --- State Signals ---
	notifications = signal<Notification[]>([]);
	docks = signal<Dock[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	// --- Table Configuration ---
	displayedColumns: string[] = ['id', 'vesselIMO', 'expectedArrival', 'cargoType', 'cargoVolume', 'status', 'actions'];

	// --- Selected Notification for Action ---
	selectedNotification = signal<Notification | null>(null);
	actionInProgress = signal(false);

	ngOnInit(): void {
		this.loadPendingNotifications();
		this.loadDocks();
	}

	loadPendingNotifications(): void {
		this.errorMessage.set(null);
		this.loading.set(true);

		this.listNotificationsUseCase.execute({ status: NotificationStatus.Submitted }).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (notifications) => {
				this.notifications.set(notifications);
			},
			error: (err) => {
				this.errorMessage.set(this.getErrorMessage(err));
				this.notifications.set([]);
			}
		});
	}

	loadDocks(): void {
		this.listDocksUseCase.execute().subscribe({
			next: (docks) => {
				this.docks.set(docks);
			},
			error: (err) => {
				console.error('Failed to load docks:', err);
			}
		});
	}

	openApproveDialog(notification: Notification): void {
		this.selectedNotification.set(notification);
		const dialogRef = this.dialog.open(ApproveDialogComponent, {
			width: '500px',
			data: {
				notification,
				docks: this.docks(),
				t: this.t
			}
		});

		dialogRef.afterClosed().subscribe(result => {
			if (result && result.dockId) {
				this.approveNotification(notification.id, result.dockId);
			}
			this.selectedNotification.set(null);
		});
	}

	openRejectDialog(notification: Notification): void {
		this.selectedNotification.set(notification);
		const dialogRef = this.dialog.open(RejectDialogComponent, {
			width: '500px',
			data: {
				notification,
				t: this.t
			}
		});

		dialogRef.afterClosed().subscribe(result => {
			if (result && result.reason) {
				this.rejectNotification(notification.id, result.reason);
			}
			this.selectedNotification.set(null);
		});
	}

	private approveNotification(notificationId: string, dockId: string): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.actionInProgress.set(true);

		console.log('=== Approving Notification ===');
		console.log('Notification ID:', notificationId);
		console.log('Dock ID:', dockId);

		this.approveNotificationUseCase.execute(notificationId, dockId).pipe(
			finalize(() => this.actionInProgress.set(false))
		).subscribe({
			next: () => {
				console.log('Notification approved successfully');
				this.successMessage.set(this.t.translate('notification_approved_success'));
				this.loadPendingNotifications();
			},
			error: (err) => {
				console.error('=== Approve Error ===');
				console.error('Error:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	private rejectNotification(notificationId: string, reason: string): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.actionInProgress.set(true);

		console.log('=== Rejecting Notification ===');
		console.log('Notification ID:', notificationId);
		console.log('Reason:', reason);

		this.rejectNotificationUseCase.execute(notificationId, reason).pipe(
			finalize(() => this.actionInProgress.set(false))
		).subscribe({
			next: () => {
				console.log('Notification rejected successfully');
				this.successMessage.set(this.t.translate('notification_rejected_success'));
				this.loadPendingNotifications();
			},
			error: (err) => {
				console.error('=== Reject Error ===');
				console.error('Error:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	private getErrorMessage(err: any): string {
		// Handle domain errors - show only the message without prefix
		if (err instanceof ValidationError) {
			return err.message;
		}
		if (err instanceof NotFoundError) {
			return err.message;
		}
		if (err instanceof BusinessRuleViolationError) {
			return err.message;
		}
		if (err instanceof DomainError) {
			return err.message;
		}

		// Extract specific error from API response
		if (err.error && Array.isArray(err.error) && err.error.length > 0) {
			return err.error.join(', ');
		}
		if (err.error && typeof err.error === 'string') {
			return err.error;
		}
		if (err.error?.message) {
			return err.error.message;
		}
		if (err.error?.title) {
			return err.error.title;
		}
		if (err.error?.errors) {
			try {
				const validationErrors = Object.values(err.error.errors).flat();
				return (validationErrors as string[]).join('; ');
			} catch (e) { /* fallback */ }
		}
		if (err.message) {
			return err.message;
		}
		return this.t.translate('notification_action_error');
	}
}

// Approve Dialog Component
@Component({
	selector: 'app-approve-dialog',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		MatDialogModule,
		MatFormFieldModule,
		MatSelectModule,
		MatButtonModule
	],
	template: `
    <h2 mat-dialog-title>{{ data.t.translate('approve_notification') }}</h2>
    <mat-dialog-content>
      <p>{{ data.t.translate('approve_notification_confirm') }}</p>
      <p><strong>{{ data.t.translate('notification_id') }}:</strong> {{ data.notification.id }}</p>
      <p><strong>{{ data.t.translate('vessel_imo') }}:</strong> {{ data.notification.vesselIMO.toString() }}</p>

      <form [formGroup]="approveForm">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>{{ data.t.translate('assign_dock') }}</mat-label>
          <mat-select formControlName="dockId" required>
            @for (dock of data.docks; track dock.id) {
              <mat-option [value]="dock.id">{{ dock.name }} ({{ dock.location }})</mat-option>
            }
          </mat-select>
          <mat-error>{{ data.t.translate('field_required') }}</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button [mat-dialog-close]="null">{{ data.t.translate('cancel') }}</button>
      <button mat-flat-button color="primary"
              [disabled]="approveForm.invalid"
              [mat-dialog-close]="{ dockId: approveForm.value.dockId }">
        {{ data.t.translate('approve') }}
      </button>
    </mat-dialog-actions>
  `,
	styles: [`
    .full-width {
      width: 100%;
      margin-top: 1rem;
    }
  `]
})
export class ApproveDialogComponent {
	data = inject<any>(MAT_DIALOG_DATA);
	private fb = inject(FormBuilder);

	approveForm: FormGroup;

	constructor() {
		this.approveForm = this.fb.group({
			dockId: ['', Validators.required]
		});
	}
}

// Reject Dialog Component
@Component({
	selector: 'app-reject-dialog',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		MatDialogModule,
		MatFormFieldModule,
		MatInputModule,
		MatButtonModule
	],
	template: `
    <h2 mat-dialog-title>{{ data.t.translate('reject_notification') }}</h2>
    <mat-dialog-content>
      <p>{{ data.t.translate('reject_notification_confirm') }}</p>
      <p><strong>{{ data.t.translate('notification_id') }}:</strong> {{ data.notification.id }}</p>
      <p><strong>{{ data.t.translate('vessel_imo') }}:</strong> {{ data.notification.vesselIMO.toString() }}</p>

      <form [formGroup]="rejectForm">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>{{ data.t.translate('rejection_reason') }}</mat-label>
          <textarea matInput formControlName="reason" rows="4" required minlength="10"></textarea>
          <mat-hint align="end">{{ rejectForm.get('reason')?.value?.length || 0 }} caracteres</mat-hint>
          <mat-error *ngIf="rejectForm.get('reason')?.hasError('required')">{{ data.t.translate('field_required') }}</mat-error>
          <mat-error *ngIf="rejectForm.get('reason')?.hasError('minlength')">Mínimo 10 caracteres</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button [mat-dialog-close]="null">{{ data.t.translate('cancel') }}</button>
      <button mat-flat-button color="warn"
              [disabled]="rejectForm.invalid"
              (click)="onReject()">
        {{ data.t.translate('reject') }}
      </button>
    </mat-dialog-actions>
  `,
	styles: [`
    .full-width {
      width: 100%;
      margin-top: 1rem;
    }
  `]
})
export class RejectDialogComponent {
	data = inject<any>(MAT_DIALOG_DATA);
	private fb = inject(FormBuilder);
	private dialogRef = inject(MatDialogRef<RejectDialogComponent>);

	rejectForm: FormGroup;

	constructor() {
		this.rejectForm = this.fb.group({
			reason: ['', [Validators.required, Validators.minLength(10)]]
		});
	}

	onReject(): void {
		if (this.rejectForm.valid) {
			const reason = this.rejectForm.get('reason')?.value;
			console.log('Dialog - Reject reason:', reason);
			console.log('Dialog - Reason length:', reason?.length);
			this.dialogRef.close({ reason: reason });
		}
	}
}

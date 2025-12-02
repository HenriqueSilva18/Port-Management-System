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
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

// Core Services
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../../core/auth.service';

// Application Layer
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';
import { CreateVisitExecutionUseCase } from '@app/application/use-cases/notification/create-visit-execution.use-case';

// Domain Models
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
	selector: 'app-notifications-search',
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
		MatSelectModule,
		MatInputModule,
		MatProgressSpinnerModule,
		MatChipsModule,
		MatDialogModule,
		MatDatepickerModule,
		MatNativeDateModule
	],
	templateUrl: './notifications-search.html',
	styleUrls: ['./notifications-search.scss']
})
export class NotificationsSearch implements OnInit {
	// --- Injections ---
	private fb = inject(FormBuilder);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	auth = inject(AuthService);
	private listNotificationsUseCase = inject(ListNotificationsUseCase);
	private createVisitExecutionUseCase = inject(CreateVisitExecutionUseCase);
	private dialog = inject(MatDialog);

	// --- State Signals ---
	notifications = signal<Notification[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	// --- Form ---
	searchForm: FormGroup;

	// --- Table Configuration ---
	displayedColumns: string[] = ['id', 'vesselIMO', 'expectedArrival', 'expectedDeparture', 'cargoType', 'cargoVolume', 'status', 'actions'];

	// --- Enums for Template ---
	notificationStatuses = [
		NotificationStatus.InProgress,
		NotificationStatus.Submitted,
		NotificationStatus.Approved,
		NotificationStatus.Rejected,
		NotificationStatus.Withdrawn
	];
	
	// --- Expose NotificationStatus for template ---
	NotificationStatus = NotificationStatus;

	constructor() {
		this.searchForm = this.fb.group({
			status: [null]
		});
	}

	ngOnInit(): void {
		this.loadNotifications();
	}

	loadNotifications(): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.loading.set(true);

		// Get the current user info
		const currentUserId = this.auth.userId();
		const currentUsername = this.auth.userName();
		const currentRole = this.auth.internalRole();

		console.log('[NOTIFICATIONS] Auth Info:', {
			id: currentUserId,
			username: currentUsername,
			role: currentRole
		});

		// Build filters based on user role
		const filters: any = {};

		// Add status filter if selected
		if (this.searchForm.value.status) {
			filters.status = this.searchForm.value.status;
		}

		// TEMPORARY HARDCODED FIX FOR TESTING
		let representativeId = currentUserId;

		// Normalize username for comparison (trim and lowercase)
		const normalizedUsername = currentUsername?.trim().toLowerCase();

		if (normalizedUsername === 'representative.test') {
			// Hardcoded CitizenId for representative.test
			representativeId = '234567890';
			console.log('[NOTIFICATIONS] Using hardcoded CitizenId for representative.test:', representativeId);
		}

		// Representatives should only see their own notifications
		if (currentRole === 'REPRESENTATIVE') {
			if (representativeId) {
				filters.representativeId = representativeId;
				console.log('[NOTIFICATIONS] Filtering by representativeId:', representativeId);
			} else {
				console.warn('[NOTIFICATIONS] Representative logged in but no ID found! This might cause all notifications to be shown.');
				// SAFETY: If we are a representative but have no ID, do NOT fetch all notifications.
				// Fetch with a dummy ID to ensure empty result instead of full leak.
				filters.representativeId = 'UNKNOWN_ID';
			}
		} else {
			console.log('[NOTIFICATIONS] No filter apply - admin or no representativeId');
		}

		console.log('[NOTIFICATIONS] Calling API with filters:', filters);

		this.listNotificationsUseCase.execute(filters).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (notifications) => {
				console.log('[NOTIFICATIONS] Received notifications:', notifications.length);
				this.notifications.set(notifications);
			},
			error: (err) => {
				console.error('[NOTIFICATIONS] Error loading notifications:', err);
				this.errorMessage.set(this.getErrorMessage(err));
				this.notifications.set([]);
			}
		});
	}

	onSearch(): void {
		this.loadNotifications();
	}

	onClear(): void {
		this.searchForm.reset();
		this.loadNotifications();
	}

	getStatusClass(status: NotificationStatus): string {
		switch (status) {
			case NotificationStatus.InProgress:
				return 'status-in-progress';
			case NotificationStatus.Submitted:
				return 'status-submitted';
			case NotificationStatus.Approved:
				return 'status-approved';
			case NotificationStatus.Rejected:
				return 'status-rejected';
			case NotificationStatus.Withdrawn:
				return 'status-withdrawn';
			default:
				return '';
		}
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
		return this.t.translate('notification_search_error');
	}

	openStartVVEDialog(notification: Notification): void {
		const dialogRef = this.dialog.open(StartVVEDialogComponent, {
			width: '500px',
			data: {
				notification,
				t: this.t,
				auth: this.auth
			}
		});

		dialogRef.afterClosed().subscribe(result => {
			if (result && result.actualArrivalTime) {
				this.startVisitExecution(notification.id, result.actualArrivalTime);
			}
		});
	}

	private startVisitExecution(notificationId: string, actualArrivalTime: Date): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.loading.set(true);

		// Get creator ID from auth service (use userName or default to SYSTEM)
		const creatorId = this.auth.userName() || 'SYSTEM';

		console.log('=== Starting Visit Execution ===');
		console.log('Notification ID:', notificationId);
		console.log('Actual Arrival Time:', actualArrivalTime);
		console.log('Creator ID:', creatorId);

		this.createVisitExecutionUseCase.execute(notificationId, actualArrivalTime, creatorId).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (visitExecution) => {
				console.log('Visit Execution created successfully:', visitExecution);
				this.successMessage.set(this.t.translate('visit_execution_created_success'));
				this.loadNotifications();
			},
			error: (err) => {
				console.error('=== Start VVE Error ===');
				console.error('Error:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}
}

// Start VVE Dialog Component
@Component({
	selector: 'app-start-vve-dialog',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		MatDialogModule,
		MatFormFieldModule,
		MatInputModule,
		MatButtonModule,
		MatDatepickerModule,
		MatNativeDateModule
	],
	template: `
    <h2 mat-dialog-title>Create Visit Execution</h2>
    <mat-dialog-content>
      <p>Start the vessel visit execution by confirming the actual arrival time.</p>
      <p><strong>Notification ID:</strong> {{ data.notification.id }}</p>
      <p><strong>Vessel IMO:</strong> {{ data.notification.vesselIMO.toString() }}</p>
      <p><strong>Expected Arrival:</strong> {{ data.notification.expectedArrival | date:'short' }}</p>

      <form [formGroup]="vveForm">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Actual Arrival Time</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="actualArrivalTime" required>
          <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
          <mat-datepicker #picker></mat-datepicker>
          <mat-error>This field is required</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button [mat-dialog-close]="null">Cancel</button>
      <button mat-flat-button color="primary"
              [disabled]="vveForm.invalid"
              [mat-dialog-close]="{ actualArrivalTime: vveForm.value.actualArrivalTime }">
        Create VVE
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
export class StartVVEDialogComponent {
	data = inject<any>(MAT_DIALOG_DATA);
	private fb = inject(FormBuilder);

	vveForm: FormGroup;

	constructor() {
		this.vveForm = this.fb.group({
			actualArrivalTime: [new Date(), Validators.required]
		});
	}
}

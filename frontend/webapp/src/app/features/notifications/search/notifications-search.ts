import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';

// Core Services
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../../core/auth.service';

// Application Layer
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';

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
		MatProgressSpinnerModule,
		MatChipsModule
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

	// --- State Signals ---
	notifications = signal<Notification[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	showOrganization = signal(false);

	// --- Form ---
	searchForm: FormGroup;

	// --- Table Configuration ---
	displayedColumns: string[] = ['id', 'vesselIMO', 'expectedArrival', 'expectedDeparture', 'cargoType', 'cargoVolume', 'status'];

	// --- Enums for Template ---
	notificationStatuses = [
		NotificationStatus.InProgress,
		NotificationStatus.Submitted,
		NotificationStatus.Approved,
		NotificationStatus.Rejected,
		NotificationStatus.Withdrawn
	];

	constructor() {
		this.searchForm = this.fb.group({
			status: [null]
		});
	}

	ngOnInit(): void {
		this.loadNotifications();
	}

	toggleOrganization(): void {
		this.showOrganization.update(v => !v);
		this.loadNotifications();
	}

	loadNotifications(): void {
		this.errorMessage.set(null);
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

		// Representatives should only see their own notifications or organization's
		if (currentRole === 'SHIPPING_AGENT_REPRESENTATIVE' || currentRole === 'REPRESENTATIVE') { // Check both for safety
			if (this.showOrganization()) {
				// Show organization notifications
				// TODO: Get real Organization ID from user profile when available
				filters.organizationId = 'ORG0000001';
				console.log('[NOTIFICATIONS] Filtering by Organization:', filters.organizationId);
			} else {
				// Show my notifications
				// Hardcoded CitizenId as requested
				filters.representativeId = '234567890';
				console.log('[NOTIFICATIONS] Filtering by Representative:', filters.representativeId);
			}
		} else {
			console.log('[NOTIFICATIONS] No filter apply - admin or other role');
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
}

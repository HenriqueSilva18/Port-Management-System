import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin, of, timeout } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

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
import { VveService } from '../../../core/services/vve.service';

// Application Layer
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';
import { CreateVisitExecutionUseCase } from '@app/application/use-cases/notification/create-visit-execution.use-case';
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
	private listDocksUseCase = inject(ListDocksUseCase);
	private vveService = inject(VveService);
	private dialog = inject(MatDialog);

	// --- State Signals ---
	notifications = signal<any[]>([]);
	docks = signal<Dock[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	showOrganization = signal<boolean>(false);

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
		this.loadDocks();
	}

	private loadDocks(): void {
		this.listDocksUseCase.execute().subscribe({
			next: (docks) => {
				this.docks.set(docks);
			},
			error: (err) => {
				console.error('[NOTIFICATIONS] Error loading docks:', err);
			}
		});
	}

	toggleOrganization(): void {
		this.showOrganization.update(v => !v);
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
				// Show notifications immediately with hasVve = false
				this.notifications.set(notifications.map(n => ({ ...n, hasVve: false })));
				// Check VVE status in background (non-blocking)
				this.checkVveStatus(notifications);
			},
			error: (err) => {
				console.error('[NOTIFICATIONS] Error loading notifications:', err);
				this.errorMessage.set(this.getErrorMessage(err));
				this.notifications.set([]);
			}
		});
	}

	/**
	 * Check VVE status for each approved notification (runs in background)
	 */
	private checkVveStatus(notifications: Notification[]): void {
		const approvedNotifications = notifications.filter(n => n.status === NotificationStatus.Approved);

		console.log('[NOTIFICATIONS] Checking VVE status for', approvedNotifications.length, 'approved notifications');

		if (approvedNotifications.length === 0) {
			console.log('[NOTIFICATIONS] No approved notifications to check');
			return;
		}

		// Check VVE status for each approved notification with reduced timeout
		const vveChecks = approvedNotifications.map(n =>
			this.vveService.checkNotificationVve(n.id).pipe(
				timeout(2000), // Reduced to 2 seconds
				map(result => {
					console.log('[NOTIFICATIONS] VVE check result for', n.id, ':', result);
					return { notificationId: n.id, hasVve: result.exists };
				}),
				catchError((err) => {
					console.warn('[NOTIFICATIONS] VVE check failed for', n.id, ':', err?.message || err);
					return of({ notificationId: n.id, hasVve: false });
				})
			)
		);

		forkJoin(vveChecks).subscribe({
			next: (results) => {
				console.log('[NOTIFICATIONS] All VVE checks completed:', results);
				const vveMap = new Map(results.map(r => [r.notificationId, r.hasVve]));
				const enrichedNotifications = notifications.map(n => ({
					...n,
					hasVve: vveMap.get(n.id) || false
				}));
				this.notifications.set(enrichedNotifications);
			},
			error: (err) => {
				console.error('[NOTIFICATIONS] forkJoin error:', err);
				// If check fails, keep showing notifications without VVE status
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
				docks: this.docks(),
				t: this.t,
				auth: this.auth
			}
		});

		dialogRef.afterClosed().subscribe(result => {
			if (result && result.actualArrivalTime) {
				this.startVisitExecution(
					notification.id,
					result.actualArrivalTime,
					result.actualDepartureTime,
					notification.vesselIMO.toString(),
					result.actualDockId,
					result.arrivalDelay,
					result.departureDelay,
					result.totalDelay,
					notification.expectedArrival ? notification.expectedArrival.toISOString() : null,
					notification.expectedDeparture ? notification.expectedDeparture.toISOString() : null
				);
			}
		});
	}

	private startVisitExecution(
		notificationId: string,
		actualArrivalTime: Date,
		actualDepartureTime: Date | null,
		vesselId: string,
		actualDockId: string,
		arrivalDelay: number | null,
		departureDelay: number | null,
		totalDelay: number | null,
		expectedArrival: string | null = null,
		expectedDeparture: string | null = null
	): void {
		this.errorMessage.set(null);
		this.successMessage.set(null);
		this.loading.set(true);

		console.log('=== Starting Visit Execution ===');
		console.log('Notification ID:', notificationId);
		console.log('Actual Arrival Time:', actualArrivalTime);
		console.log('Actual Departure Time:', actualDepartureTime);
		console.log('Actual Dock ID:', actualDockId);

		// Use VveService.createVVE to include all fields including delays
		const createRequest: any = {
			notificationId,
			vesselId,
			actualArrival: actualArrivalTime.toISOString(),
			actualDeparture: actualDepartureTime ? actualDepartureTime.toISOString() : undefined,
			actualDockId: actualDockId,
			expectedArrival: expectedArrival,
			expectedDeparture: expectedDeparture,
			status: actualDepartureTime ? 'COMPLETED' as any : 'IN_PROGRESS' as any,
			arrivalDelay,
			departureDelay,
			totalDelay
		};

		this.vveService.createVVE(createRequest).pipe(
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

// Start VVE Dialog Component - Updated with delay display (Requirements 1.1, 1.2, 2.1, 2.4, 2.5)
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
		MatNativeDateModule,
		MatSelectModule
	],
	template: `
    <h2 mat-dialog-title>{{ data.t.translate('create_vve') || 'Create Visit Execution' }}</h2>
    <mat-dialog-content>
      <p>{{ data.t.translate('create_vve_description') || 'Start the vessel visit execution by confirming the actual arrival and departure times.' }}</p>
      <p><strong>{{ data.t.translate('notification_id') || 'Notification ID' }}:</strong> {{ data.notification.id }}</p>
      <p><strong>{{ data.t.translate('vessel_imo') || 'Vessel IMO' }}:</strong> {{ data.notification.vesselIMO.toString() }}</p>
      <p><strong>{{ data.t.translate('vessel_imo') || 'Vessel IMO' }}:</strong> {{ data.notification.vesselIMO.toString() }}</p>

      <form [formGroup]="vveForm">
        <!-- Arrival Section -->
        <div class="time-section">
          <div class="time-row">
            <div class="time-field">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>{{ data.t.translate('actual_arrival_time') || 'Actual Arrival Time' }}</mat-label>
                <input matInput type="datetime-local" formControlName="actualArrivalTime" required>
                <mat-error>{{ data.t.translate('field_required') || 'This field is required' }}</mat-error>
              </mat-form-field>
            </div>
            <div class="expected-time">
              <span class="expected-label">{{ data.t.translate('expected') || 'Expected' }}:</span>
              <span class="expected-value">{{ formatExpectedTime(data.notification.expectedArrival) }}</span>
            </div>
          </div>
          @if (arrivalDelay() !== null && data.notification.expectedArrival) {
          <div class="delay-indicator" [class]="arrivalDelayClass()">
            <span>{{ data.t.translate('arrival_delay') || 'Arrival delay' }}: {{ arrivalDelayFormatted() }}</span>
          </div>
          }
        </div>

        <!-- Departure Section -->
        <div class="time-section">
          <div class="time-row">
            <div class="time-field">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>{{ data.t.translate('actual_departure_time') || 'Actual Departure Time' }}</mat-label>
                <input matInput type="datetime-local" formControlName="actualDepartureTime">
              </mat-form-field>
            </div>
            <div class="expected-time">
              <span class="expected-label">{{ data.t.translate('expected') || 'Expected' }}:</span>
              <span class="expected-value">{{ formatExpectedTime(data.notification.expectedDeparture) }}</span>
            </div>
          </div>
          @if (departureDelay() !== null && data.notification.expectedDeparture) {
          <div class="delay-indicator" [class]="departureDelayClass()">
            <span>{{ data.t.translate('departure_delay') || 'Departure delay' }}: {{ departureDelayFormatted() }}</span>
          </div>
          }
        </div>

        <!-- Total Delay -->
        @if (totalDelay() !== null) {
        <div class="total-delay-section" [class]="totalDelayClass()">
          <strong>{{ data.t.translate('total_delay') || 'Total Delay' }}: {{ totalDelayFormatted() }}</strong>
        </div>
        }

        <!-- Dock Selection -->
        <mat-form-field appearance="outline" class="full-width dock-field">
          <mat-label>{{ data.t.translate('actual_dock') || 'Actual Dock' }}</mat-label>
          <mat-select formControlName="actualDockId" required>
            @for (dock of data.docks; track dock.id) {
            <mat-option [value]="dock.id">{{ dock.name }} ({{ dock.id }})</mat-option>
            }
          </mat-select>
          <mat-error>{{ data.t.translate('field_required') || 'This field is required' }}</mat-error>
          <mat-hint>
            {{ data.t.translate('dock_hint') || 'Select the dock' }}
            @if (data.notification.assignedDock) {
             | <strong>{{ data.t.translate('expected') || 'Expected' }}: {{ data.notification.assignedDock }}</strong>
            }
          </mat-hint>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button [mat-dialog-close]="null">{{ data.t.translate('cancel') || 'Cancel' }}</button>
      <button mat-flat-button color="primary"
              [disabled]="vveForm.invalid"
              [mat-dialog-close]="{ 
                actualArrivalTime: getDateFromInput(vveForm.value.actualArrivalTime), 
                actualDepartureTime: getDateFromInput(vveForm.value.actualDepartureTime),
                actualDockId: vveForm.value.actualDockId,
                arrivalDelay: arrivalDelay(),
                departureDelay: departureDelay(),
                totalDelay: totalDelay()
              }">
        {{ data.t.translate('create_vve') || 'Create VVE' }}
      </button>
    </mat-dialog-actions>
  `,
	styles: [`
    .full-width {
      width: 100%;
    }
    .time-section {
      margin-bottom: 1rem;
      padding: 0.75rem;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .time-row {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
    }
    .time-field {
      flex: 1;
    }
    .expected-time {
      display: flex;
      flex-direction: column;
      padding-top: 0.5rem;
      min-width: 140px;
    }
    .expected-label {
      font-size: 0.75rem;
      color: #666;
    }
    .expected-value {
      font-size: 0.875rem;
      font-weight: 500;
      color: #333;
    }
    .delay-indicator {
      margin-top: 0.5rem;
      padding: 0.5rem 0.75rem;
      border-radius: 4px;
      font-size: 0.875rem;
      font-weight: 500;
    }
    .delay-late {
      background-color: #fee2e2;
      color: #dc2626;
      border-left: 3px solid #dc2626;
    }
    .delay-early {
      background-color: #dcfce7;
      color: #16a34a;
      border-left: 3px solid #16a34a;
    }
    .delay-neutral {
      background-color: #f3f4f6;
      color: #6b7280;
      border-left: 3px solid #6b7280;
    }
    .total-delay-section {
      margin: 1rem 0;
      padding: 0.75rem;
      border-radius: 4px;
      text-align: center;
    }
    .dock-field {
      margin-top: 1rem;
    }
  `]
})
export class StartVVEDialogComponent implements OnInit {
	data = inject<any>(MAT_DIALOG_DATA);
	private fb = inject(FormBuilder);

	vveForm: FormGroup;

	// Delay signals for real-time calculation
	arrivalDelay = signal<number | null>(null);
	departureDelay = signal<number | null>(null);
	totalDelay = signal<number | null>(null);
	arrivalDelayFormatted = signal<string>('N/A');
	departureDelayFormatted = signal<string>('N/A');
	totalDelayFormatted = signal<string>('N/A');
	arrivalDelayClass = signal<string>('delay-neutral');
	departureDelayClass = signal<string>('delay-neutral');
	totalDelayClass = signal<string>('delay-neutral');

	constructor() {
		this.vveForm = this.fb.group({
			actualArrivalTime: ['', Validators.required],
			actualDepartureTime: [''],  // Made optional
			actualDockId: ['', Validators.required]  // Made required
		});
	}

	ngOnInit(): void {
		// Fields should be empty as per user request
		// Expected values are displayed as labels, not pre-filled
		// Subscribe to form changes for real-time delay calculation
		this.vveForm.get('actualArrivalTime')?.valueChanges.subscribe(() => this.calculateDelays());
		this.vveForm.get('actualDepartureTime')?.valueChanges.subscribe(() => this.calculateDelays());

		// Initial calculation
		this.calculateDelays();
	}

	/**
	 * Format date to datetime-local input format
	 */
	private formatDateTimeLocal(date: Date): string {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		const hours = String(date.getHours()).padStart(2, '0');
		const minutes = String(date.getMinutes()).padStart(2, '0');
		return `${year}-${month}-${day}T${hours}:${minutes}`;
	}

	/**
	 * Format expected time for display
	 */
	formatExpectedTime(dateStr: string | null | undefined): string {
		if (!dateStr) return 'N/A';
		const date = new Date(dateStr);
		if (isNaN(date.getTime())) return 'N/A';
		return date.toLocaleString('pt-PT', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	/**
	 * Convert datetime-local input value to Date
	 */
	getDateFromInput(value: string | null): Date | null {
		if (!value) return null;
		const date = new Date(value);
		return isNaN(date.getTime()) ? null : date;
	}

	/**
	 * Calculate delays in real-time (Requirements 2.1, 2.2)
	 */
	private calculateDelays(): void {
		const actualArrival = this.getDateFromInput(this.vveForm.get('actualArrivalTime')?.value);
		const actualDeparture = this.getDateFromInput(this.vveForm.get('actualDepartureTime')?.value);
		const expectedArrival = this.data.notification?.expectedArrival ? new Date(this.data.notification.expectedArrival) : null;
		const expectedDeparture = this.data.notification?.expectedDeparture ? new Date(this.data.notification.expectedDeparture) : null;

		// Calculate arrival delay
		if (actualArrival && expectedArrival && !isNaN(expectedArrival.getTime())) {
			const delayMs = actualArrival.getTime() - expectedArrival.getTime();
			const delayMinutes = Math.round(delayMs / (1000 * 60));
			this.arrivalDelay.set(delayMinutes);
			this.arrivalDelayFormatted.set(this.formatDelayValue(delayMinutes));
			this.arrivalDelayClass.set(this.getDelayClassName(delayMinutes));
		} else {
			this.arrivalDelay.set(null);
			this.arrivalDelayFormatted.set('N/A');
			this.arrivalDelayClass.set('delay-neutral');
		}

		// Calculate departure delay
		if (actualDeparture && expectedDeparture && !isNaN(expectedDeparture.getTime())) {
			const delayMs = actualDeparture.getTime() - expectedDeparture.getTime();
			const delayMinutes = Math.round(delayMs / (1000 * 60));
			this.departureDelay.set(delayMinutes);
			this.departureDelayFormatted.set(this.formatDelayValue(delayMinutes));
			this.departureDelayClass.set(this.getDelayClassName(delayMinutes));
		} else {
			this.departureDelay.set(null);
			this.departureDelayFormatted.set('N/A');
			this.departureDelayClass.set('delay-neutral');
		}

		// Calculate total delay
		const arrival = this.arrivalDelay();
		const departure = this.departureDelay();
		if (arrival !== null) {
			const total = arrival + (departure ?? 0);
			this.totalDelay.set(total);
			this.totalDelayFormatted.set(this.formatDelayValue(total));
			this.totalDelayClass.set(this.getDelayClassName(total));
		} else {
			this.totalDelay.set(null);
			this.totalDelayFormatted.set('N/A');
			this.totalDelayClass.set('delay-neutral');
		}
	}

	/**
	 * Format delay value for display (Requirement 2.3)
	 */
	private formatDelayValue(minutes: number): string {
		if (minutes === 0) return '0 min';
		const sign = minutes > 0 ? '+' : '';
		return `${sign}${minutes} min`;
	}

	/**
	 * Get CSS class based on delay value (Requirements 2.4, 2.5)
	 */
	private getDelayClassName(minutes: number, tolerance: number = 5): string {
		if (minutes > tolerance) return 'delay-late';
		if (minutes < -tolerance) return 'delay-early';
		return 'delay-neutral';
	}
}

import { Component, OnInit, inject, signal, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin, of, timeout } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { provideIcons } from '@ng-icons/core';
import {
	lucideArrowLeft,
	lucideSearch,
	lucideX,
	lucideUser,
	lucideBuilding,
	lucideInfo,
	lucideAlertTriangle,
	lucideCheckCircle,
	lucidePlay,
	lucideShip,
	lucideRefreshCw,
	lucideCalendar,
	lucideClock,
	lucideAnchor,
	lucideBox
} from '@ng-icons/lucide';

// Spartan Infrastructure
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';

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
	selector: 'app-start-vve-form',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		HlmButtonImports,
		HlmSelectImports,
		BrnSelectImports,
		HlmDialogImports,
		BrnDialogImports
	],
	template: `
		<form [formGroup]="vveForm" (ngSubmit)="onSubmit()">
			<hlm-dialog-header>
				<h3 hlmDialogTitle>{{ t.translate('create_vve') || 'Create Visit Execution' }}</h3>
				<p hlmDialogDescription>{{ t.translate('create_vve_description') || 'Start the vessel visit execution by confirming the actual arrival and departure times.' }}</p>
			</hlm-dialog-header>

			<div class="grid gap-4 py-4">
				<div class="grid gap-2">
					<p class="text-sm"><strong>{{ t.translate('notification_id') || 'Notification ID' }}:</strong> {{ notification?.id }}</p>
					<p class="text-sm"><strong>{{ t.translate('vessel_imo') || 'Vessel IMO' }}:</strong> {{ notification?.vesselIMO?.toString() }}</p>
				</div>

				<!-- Arrival Section -->
				<div class="space-y-4 rounded-lg border p-4 bg-gray-50 dark:bg-zinc-900/50">
					<div class="flex gap-4">
						<div class="flex-1 space-y-2">
							<label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{{ t.translate('actual_arrival_time') || 'Actual Arrival Time' }}</label>
							<input type="datetime-local" formControlName="actualArrivalTime" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
							@if (vveForm.get('actualArrivalTime')?.invalid && vveForm.get('actualArrivalTime')?.touched) {
								<p class="text-sm text-destructive">{{ t.translate('field_required') || 'This field is required' }}</p>
							}
						</div>
						<div class="flex flex-col pt-8 min-w-[140px]">
							<span class="text-xs text-muted-foreground">{{ t.translate('expected') || 'Expected' }}:</span>
							<span class="text-sm font-medium">{{ formatExpectedTime(notification?.expectedArrival) }}</span>
						</div>
					</div>
					
					@if (arrivalDelay() !== null && notification?.expectedArrival) {
						<div class="rounded-md px-3 py-2 text-sm font-medium" [class]="arrivalDelayClass()">
							<span>{{ t.translate('arrival_delay') || 'Arrival delay' }}: {{ arrivalDelayFormatted() }}</span>
						</div>
					}
				</div>

				<!-- Departure Section -->
				<div class="space-y-4 rounded-lg border p-4 bg-gray-50 dark:bg-zinc-900/50">
					<div class="flex gap-4">
						<div class="flex-1 space-y-2">
							<label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{{ t.translate('actual_departure_time') || 'Actual Departure Time' }}</label>
							<input type="datetime-local" formControlName="actualDepartureTime" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
						</div>
						<div class="flex flex-col pt-8 min-w-[140px]">
							<span class="text-xs text-muted-foreground">{{ t.translate('expected') || 'Expected' }}:</span>
							<span class="text-sm font-medium">{{ formatExpectedTime(notification?.expectedDeparture) }}</span>
						</div>
					</div>

					@if (departureDelay() !== null && notification?.expectedDeparture) {
						<div class="rounded-md px-3 py-2 text-sm font-medium" [class]="departureDelayClass()">
							<span>{{ t.translate('departure_delay') || 'Departure delay' }}: {{ departureDelayFormatted() }}</span>
						</div>
					}
				</div>

				<!-- Total Delay -->
				@if (totalDelay() !== null) {
					<div class="rounded-md border p-3 text-center font-bold" [class]="totalDelayClass()">
						{{ t.translate('total_delay') || 'Total Delay' }}: {{ totalDelayFormatted() }}
					</div>
				}

				<!-- Dock Selection -->
				<div class="space-y-2">
					<label class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">{{ t.translate('actual_dock') || 'Actual Dock' }}</label>
					<brn-select class="block" formControlName="actualDockId" placeholder="Select a dock">
						<hlm-select-trigger class="w-full">
							<hlm-select-value />
						</hlm-select-trigger>
						<hlm-select-content class="w-full max-h-60 overflow-y-auto">
							@for (dock of docks; track dock.id) {
								<hlm-option [value]="dock.id">{{ dock.name }} ({{ dock.id }})</hlm-option>
							}
						</hlm-select-content>
					</brn-select>
					@if (vveForm.get('actualDockId')?.invalid && vveForm.get('actualDockId')?.touched) {
						<p class="text-sm text-destructive">{{ t.translate('field_required') || 'This field is required' }}</p>
					}
					<p class="text-xs text-muted-foreground">
						{{ t.translate('dock_hint') || 'Select the dock' }}
						@if (notification?.assignedDock) {
							| <strong>{{ t.translate('expected') || 'Expected' }}: {{ notification?.assignedDock }}</strong>
						}
					</p>
				</div>
			</div>

			<hlm-dialog-footer>
				<button hlmBtn variant="outline" type="button" (click)="onCancel()">{{ t.translate('cancel') || 'Cancel' }}</button>
				<button hlmBtn type="submit" [disabled]="vveForm.invalid">{{ t.translate('create_vve') || 'Create VVE' }}</button>
			</hlm-dialog-footer>
		</form>
	`,
	styles: [`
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
	`]
})
export class StartVveFormComponent implements OnInit {
	@Input() notification: Notification | null = null;
	@Input() docks: Dock[] = [];
	@Input() t: any;
	@Input() auth: any;
	@Output() submitForm = new EventEmitter<any>();
	@Output() cancel = new EventEmitter<void>();

	private fb = inject(FormBuilder);
	vveForm: FormGroup;

	// Delay signals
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
			actualDepartureTime: [''],
			actualDockId: ['', Validators.required]
		});
	}

	ngOnInit(): void {
		this.vveForm.get('actualArrivalTime')?.valueChanges.subscribe(() => this.calculateDelays());
		this.vveForm.get('actualDepartureTime')?.valueChanges.subscribe(() => this.calculateDelays());
		this.calculateDelays();
	}

	onCancel() {
		this.cancel.emit();
	}

	onSubmit() {
		if (this.vveForm.valid) {
			this.submitForm.emit({
				actualArrivalTime: this.getDateFromInput(this.vveForm.value.actualArrivalTime),
				actualDepartureTime: this.getDateFromInput(this.vveForm.value.actualDepartureTime),
				actualDockId: this.vveForm.value.actualDockId,
				arrivalDelay: this.arrivalDelay(),
				departureDelay: this.departureDelay(),
				totalDelay: this.totalDelay()
			});
		}
	}

	formatExpectedTime(dateStr: string | Date | null | undefined): string {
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

	getDateFromInput(value: string | null): Date | null {
		if (!value) return null;
		const date = new Date(value);
		const now = new Date();
		// Adjust for time zone offset if needed, but input type="datetime-local" sets local time
		// Date constructor from 'yyyy-MM-ddThh:mm' creates local date
		return isNaN(date.getTime()) ? null : date;
	}

	calculateDelays(): void {
		const actualArrival = this.getDateFromInput(this.vveForm.get('actualArrivalTime')?.value);
		const actualDeparture = this.getDateFromInput(this.vveForm.get('actualDepartureTime')?.value);
		const expectedArrival = this.notification?.expectedArrival ? new Date(this.notification.expectedArrival) : null;
		const expectedDeparture = this.notification?.expectedDeparture ? new Date(this.notification.expectedDeparture) : null;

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

	formatDelayValue(minutes: number): string {
		if (minutes === 0) return '0 min';
		const sign = minutes > 0 ? '+' : '';
		return `${sign}${minutes} min`;
	}

	getDelayClassName(minutes: number, tolerance: number = 5): string {
		if (minutes > tolerance) return 'delay-late';
		if (minutes < -tolerance) return 'delay-early';
		return 'delay-neutral';
	}
}

@Component({
	selector: 'app-notifications-search',
	standalone: true,
	imports: [
		CommonModule,
		RouterLink,
		ReactiveFormsModule,
		HlmButtonImports,
		HlmIconImports,
		HlmTableImports,
		HlmSelectImports,
		BrnSelectImports,
		HlmDialogImports,
		BrnDialogImports,
		StartVveFormComponent
	],
	providers: [
		provideIcons({
			lucideArrowLeft,
			lucideSearch,
			lucideX,
			lucideUser,
			lucideBuilding,
			lucideInfo,
			lucideAlertTriangle,
			lucideCheckCircle,
			lucidePlay,
			lucideShip,
			lucideRefreshCw,
			lucideCalendar,
			lucideClock,
			lucideAnchor,
			lucideBox
		})
	],
	templateUrl: './notifications-search.html',
	styleUrls: ['./notifications-search.scss']
})
export class NotificationsSearch implements OnInit {
	private fb = inject(FormBuilder);
	t = inject(TRANSLATION_SERVICE_TOKEN);
	auth = inject(AuthService);
	private listNotificationsUseCase = inject(ListNotificationsUseCase);
	private createVisitExecutionUseCase = inject(CreateVisitExecutionUseCase);
	private listDocksUseCase = inject(ListDocksUseCase);
	private vveService = inject(VveService);

	notifications = signal<any[]>([]);
	docks = signal<Dock[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);
	showOrganization = signal<boolean>(false);

	searchForm: FormGroup;

	notificationStatuses = [
		NotificationStatus.InProgress,
		NotificationStatus.Submitted,
		NotificationStatus.Approved,
		NotificationStatus.Rejected,
		NotificationStatus.Withdrawn
	];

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

		const filters: any = {};

		if (this.searchForm.value.status) {
			filters.status = this.searchForm.value.status;
		}

		const currentRole = this.auth.internalRole();
		if (currentRole === 'SHIPPING_AGENT_REPRESENTATIVE' || currentRole === 'REPRESENTATIVE') {
			if (this.showOrganization()) {
				filters.organizationId = 'ORG0000001';
			} else {
				filters.representativeId = '234567890';
			}
		}

		this.listNotificationsUseCase.execute(filters).pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (notifications) => {
				this.notifications.set(notifications.map(n => ({ ...n, hasVve: false })));
				this.checkVveStatus(notifications);
			},
			error: (err) => {
				console.error('[NOTIFICATIONS] Error loading notifications:', err);
				this.errorMessage.set(this.getErrorMessage(err));
				this.notifications.set([]);
			}
		});
	}

	private checkVveStatus(notifications: Notification[]): void {
		const approvedNotifications = notifications.filter(n => n.status === NotificationStatus.Approved);
		if (approvedNotifications.length === 0) return;

		const vveChecks = approvedNotifications.map(n =>
			this.vveService.checkNotificationVve(n.id).pipe(
				timeout(2000),
				map(result => ({ notificationId: n.id, hasVve: result.exists })),
				catchError(() => of({ notificationId: n.id, hasVve: false }))
			)
		);

		forkJoin(vveChecks).subscribe({
			next: (results) => {
				const vveMap = new Map(results.map(r => [r.notificationId, r.hasVve]));
				const enrichedNotifications = notifications.map(n => ({
					...n,
					hasVve: vveMap.get(n.id) || false
				}));
				this.notifications.set(enrichedNotifications);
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

	onStartVve(result: any, ctx: any): void {
		if (result && result.actualArrivalTime) {
			this.startVisitExecution(
				this.notifications().find(n => n.id === result.notificationId || (n as any).dialogNotificationId)?.id, // Wait, I need ID
				result.actualArrivalTime,
				result.actualDepartureTime,
				result.vesselId, // Need from somewhere, or passed in result? Note: logic below needs correcting
				result.actualDockId,
				result.arrivalDelay,
				result.departureDelay,
				result.totalDelay
			);
			ctx.close();
		}
	}

	// Refactored onStartVve to take the notification from context or closure
	handleStartVveSubmit(event: any, notification: Notification, ctx: any) {
		this.startVisitExecution(
			notification.id,
			event.actualArrivalTime,
			event.actualDepartureTime,
			notification.vesselIMO.toString(),
			event.actualDockId,
			event.arrivalDelay,
			event.departureDelay,
			event.totalDelay,
			notification.expectedArrival ? notification.expectedArrival.toISOString() : null,
			notification.expectedDeparture ? notification.expectedDeparture.toISOString() : null
		);
		ctx.close();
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
				this.successMessage.set(this.t.translate('visit_execution_created_success'));
				this.loadNotifications();
			},
			error: (err) => {
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	getStatusClass(status: NotificationStatus): string {
		switch (status) {
			case NotificationStatus.InProgress:
				return 'bg-blue-100 text-blue-800';
			case NotificationStatus.Submitted:
				return 'bg-yellow-100 text-yellow-800';
			case NotificationStatus.Approved:
				return 'bg-green-100 text-green-800';
			case NotificationStatus.Rejected:
				return 'bg-red-100 text-red-800';
			case NotificationStatus.Withdrawn:
				return 'bg-gray-100 text-gray-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	}

	private getErrorMessage(err: any): string {
		if (err instanceof ValidationError) return err.message;
		if (err instanceof NotFoundError) return err.message;
		if (err instanceof BusinessRuleViolationError) return err.message;
		if (err instanceof DomainError) return err.message;
		if (err.error?.message) return err.error.message;
		if (err.message) return err.message;
		return this.t.translate('notification_search_error');
	}
}

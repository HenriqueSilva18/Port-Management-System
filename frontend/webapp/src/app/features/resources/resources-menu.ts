/**
 * Manage Resources Component
 * Main page for viewing and managing physical resources catalog
 * Using Spartan UI Components (similar to docks/storage-areas)
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { finalize, forkJoin, map } from 'rxjs';
import { filter } from 'rxjs/operators';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
	lucidePlus,
	lucideEdit,
	lucideRefreshCw,
	lucideArrowLeft,
	lucideX,
	lucideAlertTriangle,
	lucideChevronLeft,
	lucideChevronRight,
	lucideTruck,
	lucideEye,
	lucideAnchor
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ResourcesService } from '../../core/services/resources.service';
import { QualificationsService } from '../../core/services/qualifications.service';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';

interface Qualification {
	code: string;
	name: string;
}

interface PhysicalResource {
	code: string;
	description: string;
	type: string;
	status: string;
	assignedArea?: string;
	containersPerHour?: number;
	containersPerTrip?: number;
	avgSpeedPerHour?: number;
	setupTimeMinutes?: number;
	setupTimeFormatted?: string;
	requiredStaff?: { [key: string]: number };
	requiredQualifications?: { qualificationCode: string; qualificationName: string; requiredCount: number }[];
	operationalWindows?: { day: string; startTime: string; endTime: string }[];
}

@Component({
	selector: 'app-resources-menu',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		RouterOutlet,
		...HlmButtonImports,
		...HlmTableImports,
		...HlmDialogImports,
		...HlmIconImports,
		...HlmSelectImports,
		...BrnDialogImports,
		...BrnSelectImports
	],
	providers: [
		provideIcons({
			lucidePlus,
			lucideEdit,
			lucideRefreshCw,
			lucideArrowLeft,
			lucideX,
			lucideAlertTriangle,
			lucideChevronLeft,
			lucideChevronRight,
			lucideTruck,
			lucideEye,
			lucideAnchor
		})
	],
	templateUrl: './resources-menu.html',
	styleUrls: ['./resources-menu.scss']
})
export class ResourcesMenu implements OnInit {
	// Injections
	private resourcesService = inject(ResourcesService);
	private qualificationsService = inject(QualificationsService);
	private listDocksUseCase = inject(ListDocksUseCase);
	private router = inject(Router);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	// State signals
	resources = signal<PhysicalResource[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	// Filter state
	filterCode = signal('');
	filterDescription = signal('');

	// Pagination state
	currentPage = signal(1);
	pageSize = signal(10);
	pageSizeOptions = [5, 10, 20, 50];

	// Selected resource for edit
	selectedResource = signal<PhysicalResource | null>(null);

	// Resource types and statuses
	resourceTypes = ['STS_CRANE', 'RTG_CRANE', 'REACH_STACKER', 'FORKLIFT', 'TRUCK'];
	statusOptions = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];
	weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

	// Form state
	formDescription = signal('');
	formType = signal('');
	formStatus = signal('');
	formAssignedArea = signal('');
	formContainersPerHour = signal<number | null>(null);
	formContainersPerTrip = signal<number | null>(null);
	formAvgSpeedPerHour = signal<number | null>(null);
	formSetupTimeMinutes = signal<number>(0);
	formStatusChangeReason = signal('');
	formQualifications = signal<string[]>([]);
	formOperationalWindows = signal<{ day: string; startTime: string; endTime: string }[]>([]);
	qualificationInput = signal('');

	// Available options from database
	availableQualifications = signal<Qualification[]>([]);
	availableDocks = signal<Dock[]>([]);
	// Validation state
	formSubmitting = signal(false);
	formSubmitted = signal(false);
	descriptionTouched = signal(false);
	typeTouched = signal(false);

	// Route check for child routes
	isRootRoute = signal(this.checkIsRootRoute(this.router.url));

	constructor() {
		this.router.events.pipe(
			filter((event): event is NavigationEnd => event instanceof NavigationEnd)
		).subscribe((event: NavigationEnd) => {
			this.isRootRoute.set(this.checkIsRootRoute(event.urlAfterRedirects));
		});
	}

	private checkIsRootRoute(url: string): boolean {
		return url === '/resources' || url === '/resources/';
	}

	// Computed validation
	isDescriptionInvalid = computed(() => {
		return (this.descriptionTouched() || this.formSubmitted()) && !this.formDescription().trim();
	});

	isTypeInvalid = computed(() => {
		return (this.typeTouched() || this.formSubmitted()) && !this.formType().trim();
	});

	isFormValid = computed(() => {
		return this.formDescription().trim() !== '' && this.formType().trim() !== '';
	});

	// Type-specific field visibility
	isCraneType = computed(() => {
		const type = this.formType();
		return type === 'STS_CRANE' || type === 'RTG_CRANE';
	});

	isTransportType = computed(() => {
		const type = this.formType();
		return type === 'TRUCK' || type === 'REACH_STACKER' || type === 'FORKLIFT';
	});

	// Computed: filtered list
	filteredResources = computed(() => {
		let resources = this.resources();

		const codeFilter = this.filterCode().toLowerCase();
		if (codeFilter) {
			resources = resources.filter(r =>
				r.code.toLowerCase().includes(codeFilter)
			);
		}

		const descriptionFilter = this.filterDescription().toLowerCase();
		if (descriptionFilter) {
			resources = resources.filter(r =>
				r.description.toLowerCase().includes(descriptionFilter)
			);
		}

		return resources;
	});

	// Computed: paginated list
	paginatedResources = computed(() => {
		const resources = this.filteredResources();
		const page = this.currentPage();
		const size = this.pageSize();
		const start = (page - 1) * size;
		return resources.slice(start, start + size);
	});

	// Computed: total pages
	totalPages = computed(() => {
		return Math.ceil(this.filteredResources().length / this.pageSize());
	});

	// Computed: page info for display
	pageInfo = computed(() => {
		const total = this.filteredResources().length;
		const page = this.currentPage();
		const size = this.pageSize();
		const start = Math.min((page - 1) * size + 1, total);
		const end = Math.min(page * size, total);
		return { start, end, total };
	});

	ngOnInit(): void {
		this.loadResources();
	}

	/**
	 * Load resources from backend
	 */
	loadResources(): void {
		this.errorMessage.set(null);
		this.loading.set(true);

		forkJoin({
			resources: this.resourcesService.searchPhysicalResources(),
			qualifications: this.qualificationsService.getQualifications(),
			docks: this.listDocksUseCase.execute()
		}).pipe(
			map(({ resources, qualifications, docks }) => {
				// Store available options for dropdowns
				this.availableQualifications.set(qualifications.map((q: any) => ({
					code: q.code,
					name: q.name || q.code
				})));
				this.availableDocks.set(docks);

				const qualificationsMap = new Map<string, any>();
				qualifications.forEach((qual: any) => {
					qualificationsMap.set(qual.code, qual);
				});

				return resources.map((resource: any) =>
					this.transformRequiredStaff(resource, qualificationsMap)
				);
			}),
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (resources) => {
				this.resources.set(resources);
			},
			error: (err) => {
				console.error('Error loading resources:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	/**
	 * Transform requiredStaff map into requiredQualifications array
	 */
	private transformRequiredStaff(resource: any, qualificationsMap: Map<string, any>): PhysicalResource {
		const requiredQualifications: any[] = [];

		if (resource.requiredStaff && typeof resource.requiredStaff === 'object') {
			Object.entries(resource.requiredStaff).forEach(([code, count]) => {
				const qualification = qualificationsMap.get(code);
				requiredQualifications.push({
					qualificationCode: code,
					qualificationName: qualification?.name || code,
					requiredCount: count
				});
			});
		}

		return {
			...resource,
			requiredQualifications
		};
	}

	/**
	 * Pagination: go to previous page
	 */
	prevPage(): void {
		if (this.currentPage() > 1) {
			this.currentPage.update(p => p - 1);
		}
	}

	/**
	 * Pagination: go to next page
	 */
	nextPage(): void {
		if (this.currentPage() < this.totalPages()) {
			this.currentPage.update(p => p + 1);
		}
	}

	/**
	 * Pagination: go to specific page
	 */
	goToPage(page: number): void {
		if (page >= 1 && page <= this.totalPages()) {
			this.currentPage.set(page);
		}
	}

	/**
	 * Handle page size change - reset to page 1
	 */
	onPageSizeChange(size: number): void {
		this.pageSize.set(size);
		this.currentPage.set(1);
	}

	/**
	 * Open create dialog - reset form
	 */
	openCreateDialog(): void {
		this.resetForm();
		this.selectedResource.set(null);
	}

	/**
	 * Open edit dialog - populate form with selected resource data
	 */
	openEditDialog(resource: PhysicalResource): void {
		this.resetForm();
		this.selectedResource.set(resource);
		this.formDescription.set(resource.description);
		this.formType.set(resource.type);
		this.formStatus.set(resource.status);
		this.formAssignedArea.set(resource.assignedArea || '');
		this.formContainersPerHour.set(resource.containersPerHour || null);
		this.formContainersPerTrip.set(resource.containersPerTrip || null);
		this.formAvgSpeedPerHour.set(resource.avgSpeedPerHour || null);
		this.formSetupTimeMinutes.set(resource.setupTimeMinutes || 0);

		// Set qualifications
		if (resource.requiredStaff) {
			this.formQualifications.set(Object.keys(resource.requiredStaff));
		}

		// Set operational windows
		if (resource.operationalWindows) {
			this.formOperationalWindows.set([...resource.operationalWindows]);
		}
	}

	/**
	 * Reset form fields
	 */
	private resetForm(): void {
		this.formDescription.set('');
		this.formType.set('');
		this.formStatus.set('');
		this.formAssignedArea.set('');
		this.formContainersPerHour.set(null);
		this.formContainersPerTrip.set(null);
		this.formAvgSpeedPerHour.set(null);
		this.formSetupTimeMinutes.set(0);
		this.formStatusChangeReason.set('');
		this.formQualifications.set([]);
		this.formOperationalWindows.set([]);
		this.qualificationInput.set('');
		this.formSubmitted.set(false);
		this.descriptionTouched.set(false);
		this.typeTouched.set(false);
		this.errorMessage.set(null);
		this.successMessage.set(null);
	}

	/**
	 * Add qualification
	 */
	addQualification(): void {
		const value = this.qualificationInput().trim();
		if (value && !this.formQualifications().includes(value)) {
			this.formQualifications.update(q => [...q, value]);
			this.qualificationInput.set('');
		}
	}

	/**
	 * Remove qualification
	 */
	removeQualification(index: number): void {
		this.formQualifications.update(q => q.filter((_, i) => i !== index));
	}

	/**
	 * Add operational window
	 */
	addOperationalWindow(): void {
		this.formOperationalWindows.update(w => [...w, { day: '', startTime: '', endTime: '' }]);
	}

	/**
	 * Remove operational window
	 */
	removeOperationalWindow(index: number): void {
		this.formOperationalWindows.update(w => w.filter((_, i) => i !== index));
	}

	/**
	 * Update operational window
	 */
	updateOperationalWindow(index: number, field: 'day' | 'startTime' | 'endTime', value: string): void {
		this.formOperationalWindows.update(windows => {
			const updated = [...windows];
			updated[index] = { ...updated[index], [field]: value };
			return updated;
		});
	}

	/**
	 * Create new resource
	 */
	onCreate(ctx: { close: () => void }): void {
		this.formSubmitted.set(true);
		if (!this.isFormValid()) {
			return;
		}

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const requiredStaff: { [key: string]: number } = {};
		this.formQualifications().forEach(q => {
			requiredStaff[q] = 1;
		});

		const body: any = {
			description: this.formDescription(),
			type: this.formType(),
			setupTimeMinutes: this.formSetupTimeMinutes(),
			requiredStaff: Object.keys(requiredStaff).length > 0 ? requiredStaff : null,
			operationalWindows: this.formOperationalWindows().length > 0 ?
				this.formOperationalWindows().map(w => ({
					Day: w.day,
					StartTime: w.startTime,
					EndTime: w.endTime
				})) : null
		};
		if (this.formContainersPerHour()) body.containersPerHour = this.formContainersPerHour();
		if (this.formContainersPerTrip()) body.containersPerTrip = this.formContainersPerTrip();
		if (this.formAvgSpeedPerHour()) body.avgSpeedPerHour = this.formAvgSpeedPerHour();
		if (this.formAssignedArea()) body.assignedArea = this.formAssignedArea();
		if (this.formStatus()) body.status = this.formStatus();

		this.resourcesService.createPhysicalResource({ body })
			.pipe(finalize(() => this.formSubmitting.set(false)))
			.subscribe({
				next: () => {
					this.successMessage.set(this.t.translate('success_creating_resource'));
					ctx.close();
					this.loadResources();
					setTimeout(() => this.successMessage.set(null), 5000);
				},
				error: (err) => {
					console.error('Error creating resource:', err);
					this.errorMessage.set(this.getErrorMessage(err));
				}
			});
	}

	/**
	 * Update resource
	 */
	onUpdate(ctx: { close: () => void }): void {
		const selected = this.selectedResource();
		if (!selected) {
			return;
		}

		this.formSubmitted.set(true);
		if (!this.isFormValid()) {
			return;
		}

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const requiredStaff: { [key: string]: number } = {};
		this.formQualifications().forEach(q => {
			requiredStaff[q] = 1;
		});

		const body: any = {
			requiredStaff: Object.keys(requiredStaff).length > 0 ? requiredStaff : null,
			operationalWindows: this.formOperationalWindows().length > 0 ?
				this.formOperationalWindows().map(w => ({
					Day: w.day,
					StartTime: w.startTime,
					EndTime: w.endTime
				})) : null
		};
		if (this.formDescription()) body.description = this.formDescription();
		if (this.formType()) body.type = this.formType();
		if (this.formContainersPerHour() !== null) body.containersPerHour = this.formContainersPerHour();
		if (this.formContainersPerTrip() !== null) body.containersPerTrip = this.formContainersPerTrip();
		if (this.formAvgSpeedPerHour() !== null) body.avgSpeedPerHour = this.formAvgSpeedPerHour();
		if (this.formAssignedArea()) body.assignedArea = this.formAssignedArea();
		if (this.formStatus()) body.status = this.formStatus();
		if (this.formSetupTimeMinutes() !== null) body.setupTimeMinutes = this.formSetupTimeMinutes();
		if (this.formStatusChangeReason()) body.statusChangeReason = this.formStatusChangeReason();

		this.resourcesService.updatePhysicalResource({ code: selected.code, body })
			.pipe(finalize(() => this.formSubmitting.set(false)))
			.subscribe({
				next: () => {
					this.successMessage.set(this.t.translate('success_updating_resource'));
					ctx.close();
					this.loadResources();
					setTimeout(() => this.successMessage.set(null), 5000);
				},
				error: (err) => {
					console.error('Error updating resource:', err);
					this.errorMessage.set(this.getErrorMessage(err));
				}
			});
	}

	/**
	 * Clear filters
	 */
	clearFilters(): void {
		this.filterCode.set('');
		this.filterDescription.set('');
	}

	/**
	 * Get translated type name
	 */
	getTranslatedType(type: string): string {
		return this.t.translate(type) || type;
	}

	/**
	 * Get translated status
	 */
	getTranslatedStatus(status: string): string {
		return this.t.translate(status) || status;
	}

	/**
	 * Get translated day
	 */
	getTranslatedDay(day: string): string {
		return this.t.translate(day) || day;
	}

	/**
	 * Get qualification name from code
	 */
	getQualificationName(code: string): string {
		const qual = this.availableQualifications().find(q => q.code === code);
		return qual ? `${qual.name} (${code})` : code;
	}

	/**
	 * Get icon for resource type
	 */
	getResourceIcon(type: string): string {
		if (type === 'STS_CRANE' || type === 'RTG_CRANE') {
			return 'lucideAnchor';
		}
		return 'lucideTruck';
	}

	/**
	 * Get status color
	 */
	getStatusColor(status: string): string {
		switch (status?.toUpperCase()) {
			case 'ACTIVE':
				return '#22c55e'; // Green
			case 'MAINTENANCE':
				return '#f59e0b'; // Yellow/Amber
			case 'INACTIVE':
				return '#ef4444'; // Red
			default:
				return '#6b7280'; // Gray
		}
	}

	/**
	 * Get required qualifications string
	 */
	getRequiredQualifications(resource: PhysicalResource): string {
		if (!resource.requiredQualifications || resource.requiredQualifications.length === 0) {
			return '-';
		}
		return resource.requiredQualifications
			.map(req => `${req.qualificationName} (×${req.requiredCount})`)
			.join(', ');
	}

	/**
	 * Get operational windows string
	 */
	getOperationalWindows(resource: PhysicalResource): string {
		if (!resource.operationalWindows || resource.operationalWindows.length === 0) {
			return '-';
		}
		return resource.operationalWindows
			.map(w => `${this.getTranslatedDay(w.day)} ${w.startTime}-${w.endTime}`)
			.join('; ');
	}

	/**
	 * Navigate back
	 */
	onBack(): void {
		window.history.back();
	}

	/**
	 * Extract error message from HTTP error
	 */
	private getErrorMessage(err: unknown): string {
		const error = err as { error?: { message?: string; Errors?: string[]; Message?: string; error?: string } | string[] | string; message?: string };
		if (error.error) {
			if (Array.isArray(error.error)) {
				return error.error.join(', ');
			}
			if (typeof error.error === 'string') {
				return error.error;
			}
			if (error.error.error) {
				return error.error.error;
			}
			if (error.error.Errors && Array.isArray(error.error.Errors)) {
				return error.error.Errors.join(', ');
			}
			if (error.error.Message) {
				return error.error.Message;
			}
			if (error.error.message) {
				return error.error.message;
			}
		}
		if (error.message) {
			return error.message;
		}
		return 'An error occurred';
	}
}

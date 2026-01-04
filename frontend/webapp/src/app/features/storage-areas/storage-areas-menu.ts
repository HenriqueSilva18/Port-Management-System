/**
 * Manage Storage Areas Component
 * Main page for viewing and managing storage areas catalog
 * Using Spartan UI Components (similar to docks)
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { finalize } from 'rxjs/operators';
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
	lucideWarehouse
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { StorageAreasService } from '../../core/services/storage-areas.service';

interface StorageArea {
	id: string;
	name: string;
	location: string;
	type: string;
	maximumCapacityTEUs: number;
	currentOccupancyTEUs: number;
}

@Component({
	selector: 'app-storage-areas-menu',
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
			lucideWarehouse
		})
	],
	templateUrl: './storage-areas-menu.html',
	styleUrls: ['./storage-areas-menu.scss']
})
export class StorageAreasMenu implements OnInit {
	// Injections
	private storageAreasService = inject(StorageAreasService);
	private router = inject(Router);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	// State signals
	storageAreas = signal<StorageArea[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	// Filter state
	filterName = signal('');
	filterLocation = signal('');

	// Pagination state
	currentPage = signal(1);
	pageSize = signal(10);
	pageSizeOptions = [5, 10, 20, 50];

	// Selected storage area for edit
	selectedStorageArea = signal<StorageArea | null>(null);

	// Storage area types
	storageAreaTypes = ['Warehouse', 'Yard'];

	// Form state
	formName = signal('');
	formLocation = signal('');
	formType = signal('');
	formMaxCapacity = signal<number>(0);
	formCurrentOccupancy = signal<number>(0);

	// Validation state
	formSubmitting = signal(false);
	formSubmitted = signal(false);
	nameTouched = signal(false);
	locationTouched = signal(false);
	typeTouched = signal(false);
	maxCapacityTouched = signal(false);
	currentOccupancyTouched = signal(false);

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
		return url === '/storage-areas' || url === '/storage-areas/';
	}

	// Computed validation
	isNameInvalid = computed(() => {
		return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
	});

	isLocationInvalid = computed(() => {
		return (this.locationTouched() || this.formSubmitted()) && !this.formLocation().trim();
	});

	isTypeInvalid = computed(() => {
		return (this.typeTouched() || this.formSubmitted()) && !this.formType().trim();
	});

	isMaxCapacityInvalid = computed(() => {
		return (this.maxCapacityTouched() || this.formSubmitted()) && (this.formMaxCapacity() <= 0);
	});

	isCurrentOccupancyInvalid = computed(() => {
		return (this.currentOccupancyTouched() || this.formSubmitted()) && (this.formCurrentOccupancy() < 0);
	});

	isFormValid = computed(() => {
		return this.formName().trim() !== '' &&
			this.formLocation().trim() !== '' &&
			this.formType().trim() !== '' &&
			this.formMaxCapacity() > 0 &&
			this.formCurrentOccupancy() >= 0;
	});

	// Computed: filtered list
	filteredStorageAreas = computed(() => {
		let areas = this.storageAreas();

		const nameFilter = this.filterName().toLowerCase();
		if (nameFilter) {
			areas = areas.filter(sa =>
				sa.name.toLowerCase().includes(nameFilter) ||
				sa.id.toLowerCase().includes(nameFilter)
			);
		}

		const locationFilter = this.filterLocation().toLowerCase();
		if (locationFilter) {
			areas = areas.filter(sa =>
				sa.location.toLowerCase().includes(locationFilter)
			);
		}

		return areas;
	});

	// Computed: paginated list
	paginatedStorageAreas = computed(() => {
		const areas = this.filteredStorageAreas();
		const page = this.currentPage();
		const size = this.pageSize();
		const start = (page - 1) * size;
		return areas.slice(start, start + size);
	});

	// Computed: total pages
	totalPages = computed(() => {
		return Math.ceil(this.filteredStorageAreas().length / this.pageSize());
	});

	// Computed: page info for display
	pageInfo = computed(() => {
		const total = this.filteredStorageAreas().length;
		const page = this.currentPage();
		const size = this.pageSize();
		const start = Math.min((page - 1) * size + 1, total);
		const end = Math.min(page * size, total);
		return { start, end, total };
	});

	ngOnInit(): void {
		this.loadStorageAreas();
	}

	/**
	 * Load storage areas from backend
	 */
	loadStorageAreas(): void {
		this.errorMessage.set(null);
		this.loading.set(true);

		this.storageAreasService.getAllStorageAreas()
			.pipe(finalize(() => this.loading.set(false)))
			.subscribe({
				next: (areas) => {
					this.storageAreas.set(areas);
				},
				error: (err) => {
					console.error('Error loading storage areas:', err);
					this.errorMessage.set(this.getErrorMessage(err));
				}
			});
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
		this.selectedStorageArea.set(null);
	}

	/**
	 * Open edit dialog - populate form with selected storage area data
	 */
	openEditDialog(storageArea: StorageArea): void {
		this.resetForm();
		this.selectedStorageArea.set(storageArea);
		this.formName.set(storageArea.name);
		this.formLocation.set(storageArea.location);
		this.formType.set(storageArea.type);
		this.formMaxCapacity.set(storageArea.maximumCapacityTEUs);
		this.formCurrentOccupancy.set(storageArea.currentOccupancyTEUs);
	}

	/**
	 * Reset form fields
	 */
	private resetForm(): void {
		this.formName.set('');
		this.formLocation.set('');
		this.formType.set('');
		this.formMaxCapacity.set(0);
		this.formCurrentOccupancy.set(0);
		this.formSubmitted.set(false);
		this.nameTouched.set(false);
		this.locationTouched.set(false);
		this.typeTouched.set(false);
		this.maxCapacityTouched.set(false);
		this.currentOccupancyTouched.set(false);
		this.errorMessage.set(null);
		this.successMessage.set(null);
	}

	/**
	 * Create new storage area
	 */
	onCreate(ctx: { close: () => void }): void {
		this.formSubmitted.set(true);
		if (!this.isFormValid()) {
			return;
		}

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const body = {
			name: this.formName(),
			location: this.formLocation(),
			type: this.formType(),
			maximumCapacityTEUs: this.formMaxCapacity(),
			currentOccupancyTEUs: this.formCurrentOccupancy()
		};

		this.storageAreasService.createStorageArea({ body })
			.pipe(finalize(() => this.formSubmitting.set(false)))
			.subscribe({
				next: () => {
					this.successMessage.set(this.t.translate('success_creating_storage_area'));
					ctx.close();
					this.loadStorageAreas();
					setTimeout(() => this.successMessage.set(null), 5000);
				},
				error: (err) => {
					console.error('Error creating storage area:', err);
					this.errorMessage.set(this.getErrorMessage(err));
				}
			});
	}

	/**
	 * Update storage area
	 */
	onUpdate(ctx: { close: () => void }): void {
		const selected = this.selectedStorageArea();
		if (!selected) {
			return;
		}

		this.formSubmitted.set(true);
		if (!this.isFormValid()) {
			return;
		}

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const body = {
			name: this.formName(),
			location: this.formLocation(),
			type: this.formType(),
			maximumCapacityTEUs: this.formMaxCapacity(),
			currentOccupancyTEUs: this.formCurrentOccupancy()
		};

		this.storageAreasService.updateStorageArea({ id: selected.id, body })
			.pipe(finalize(() => this.formSubmitting.set(false)))
			.subscribe({
				next: () => {
					this.successMessage.set(this.t.translate('success_updating_storage_area'));
					ctx.close();
					this.loadStorageAreas();
					setTimeout(() => this.successMessage.set(null), 5000);
				},
				error: (err) => {
					console.error('Error updating storage area:', err);
					this.errorMessage.set(this.getErrorMessage(err));
				}
			});
	}

	/**
	 * Clear filters
	 */
	clearFilters(): void {
		this.filterName.set('');
		this.filterLocation.set('');
	}

	/**
	 * Get translated type name
	 */
	getTranslatedType(type: string): string {
		const key = `storage_area_type_${type.toLowerCase()}`;
		return this.t.translate(key);
	}

	/**
	 * Calculate occupancy percentage
	 */
	getOccupancyPercentage(storageArea: StorageArea): number {
		if (!storageArea.maximumCapacityTEUs || storageArea.maximumCapacityTEUs === 0) {
			return 0;
		}
		const percentage = (storageArea.currentOccupancyTEUs / storageArea.maximumCapacityTEUs) * 100;
		return Math.min(Math.round(percentage), 100);
	}

	/**
	 * Get color based on occupancy level
	 * Green: < 70%, Yellow: 70-90%, Red: > 90%
	 */
	getOccupancyColor(storageArea: StorageArea): string {
		const percentage = this.getOccupancyPercentage(storageArea);
		if (percentage >= 90) {
			return '#ef4444'; // Red
		} else if (percentage >= 70) {
			return '#f59e0b'; // Yellow/Amber
		}
		return '#22c55e'; // Green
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
		const error = err as { error?: { message?: string; Errors?: string[]; Message?: string } | string[] | string; message?: string };
		if (error.error) {
			if (Array.isArray(error.error)) {
				return error.error.join(', ');
			}
			if (typeof error.error === 'string') {
				return error.error;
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

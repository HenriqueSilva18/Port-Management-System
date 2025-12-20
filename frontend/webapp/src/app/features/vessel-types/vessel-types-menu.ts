/**
 * Manage Vessel Types Component
 * Main page for viewing and managing vessel types catalog
 * Using Spartan UI Components (similar to docks-menu)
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
    lucideShip
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { CreateVesselTypeUseCase } from '@app/application/use-cases/vessel/create-vessel-type.use-case';
import { UpdateVesselTypeUseCase } from '@app/application/use-cases/vessel/update-vessel-type.use-case';

@Component({
    selector: 'app-vessel-types-menu',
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
            lucideShip
        })
    ],
    templateUrl: './vessel-types-menu.html',
    styleUrls: ['./vessel-types-menu.scss']
})
export class VesselTypesMenu implements OnInit {
    // Injections
    private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
    private createVesselTypeUseCase = inject(CreateVesselTypeUseCase);
    private updateVesselTypeUseCase = inject(UpdateVesselTypeUseCase);
    private router = inject(Router);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State
    vesselTypes = signal<VesselType[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filters
    filterName = signal('');
    filterDescription = signal('');

    // Pagination
    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 25, 50];

    // Selected vessel type for edit
    selectedVesselType = signal<VesselType | null>(null);

    // Form state
    formName = signal('');
    formDescription = signal('');
    formCapacity = signal<number>(0);
    formMaxBays = signal<number>(0);
    formMaxRows = signal<number>(0);
    formMaxTier = signal<number>(0);

    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    nameTouched = signal(false);
    descriptionTouched = signal(false);
    capacityTouched = signal(false);
    maxBaysTouched = signal(false);
    maxRowsTouched = signal(false);
    maxTierTouched = signal(false);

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
        return url === '/vessel-types' || url === '/vessel-types/';
    }

    // Computed validation
    isNameInvalid = computed(() => {
        return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
    });

    isDescriptionInvalid = computed(() => {
        return (this.descriptionTouched() || this.formSubmitted()) && !this.formDescription().trim();
    });

    isCapacityInvalid = computed(() => {
        return (this.capacityTouched() || this.formSubmitted()) && (this.formCapacity() <= 0);
    });

    isMaxBaysInvalid = computed(() => {
        return (this.maxBaysTouched() || this.formSubmitted()) && (this.formMaxBays() <= 0);
    });

    isMaxRowsInvalid = computed(() => {
        return (this.maxRowsTouched() || this.formSubmitted()) && (this.formMaxRows() <= 0);
    });

    isMaxTierInvalid = computed(() => {
        return (this.maxTierTouched() || this.formSubmitted()) && (this.formMaxTier() <= 0);
    });

    isFormValid = computed(() => {
        return this.formName().trim() !== '' &&
            this.formDescription().trim() !== '' &&
            this.formCapacity() > 0 &&
            this.formMaxBays() > 0 &&
            this.formMaxRows() > 0 &&
            this.formMaxTier() > 0;
    });

    // Computed: filtered list
    filteredVesselTypes = computed(() => {
        let types = this.vesselTypes();
        const nameFilter = this.filterName().toLowerCase().trim();
        const descFilter = this.filterDescription().toLowerCase().trim();

        if (nameFilter) {
            types = types.filter(t => t.name.toLowerCase().includes(nameFilter));
        }
        if (descFilter) {
            types = types.filter(t => t.description.toLowerCase().includes(descFilter));
        }
        return types;
    });

    // Computed: paginated list
    paginatedVesselTypes = computed(() => {
        const filtered = this.filteredVesselTypes();
        const start = (this.currentPage() - 1) * this.pageSize();
        const end = start + this.pageSize();
        return filtered.slice(start, end);
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.filteredVesselTypes().length / this.pageSize()) || 1;
    });

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.filteredVesselTypes().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadVesselTypes();
    }

    /**
     * Load all vessel types
     */
    loadVesselTypes(): void {
        this.loading.set(true);
        this.errorMessage.set(null);

        this.listVesselTypesUseCase.execute({}).pipe(
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: (vesselTypes) => {
                this.vesselTypes.set(vesselTypes);
            },
            error: (err: unknown) => {
                console.error('Error loading vessel types:', err);
                this.errorMessage.set(this.getErrorMessage(err));
            }
        });
    }

    /**
     * Handle pagination
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
        }
    }

    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
        }
    }

    prevPage(): void {
        console.log('prevPage', this.currentPage());
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
        }
    }

    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
    }

    /**
     * Open create dialog
     */
    openCreateDialog(): void {
        this.resetForm();
        this.selectedVesselType.set(null);
    }

    /**
     * Open edit dialog - populate form with selected vessel type data
     */
    openEditDialog(vesselType: VesselType): void {
        this.resetForm();
        this.selectedVesselType.set(vesselType);
        this.formName.set(vesselType.name);
        this.formDescription.set(vesselType.description);
        this.formCapacity.set(vesselType.capacity ?? 0);
        this.formMaxBays.set(vesselType.maxBays ?? 0);
        this.formMaxRows.set(vesselType.maxRows ?? 0);
        this.formMaxTier.set(vesselType.maxTier ?? 0);
    }

    /**
     * Reset form fields
     */
    private resetForm(): void {
        this.formName.set('');
        this.formDescription.set('');
        this.formCapacity.set(0);
        this.formMaxBays.set(0);
        this.formMaxRows.set(0);
        this.formMaxTier.set(0);
        this.formSubmitted.set(false);
        this.nameTouched.set(false);
        this.descriptionTouched.set(false);
        this.capacityTouched.set(false);
        this.maxBaysTouched.set(false);
        this.maxRowsTouched.set(false);
        this.maxTierTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new vessel type
     */
    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (!this.isFormValid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const input = {
            name: this.formName().trim(),
            description: this.formDescription().trim(),
            capacity: this.formCapacity(),
            maxBays: this.formMaxBays(),
            maxRows: this.formMaxRows(),
            maxTier: this.formMaxTier()
        };

        this.createVesselTypeUseCase.execute(input)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating'));
                    ctx.close();
                    this.loadVesselTypes();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err: unknown) => {
                    console.error('Error creating vessel type:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Update vessel type
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedVesselType();
        if (!selected) {
            return;
        }

        this.formSubmitted.set(true);
        if (!this.isFormValid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const input = {
            originalName: selected.name,
            name: this.formName().trim(),
            description: this.formDescription().trim(),
            capacity: this.formCapacity(),
            maxBays: this.formMaxBays(),
            maxRows: this.formMaxRows(),
            maxTier: this.formMaxTier()
        };

        this.updateVesselTypeUseCase.execute(input)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating'));
                    ctx.close();
                    this.loadVesselTypes();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err: unknown) => {
                    console.error('Error updating vessel type:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Clear filters
     */
    clearFilters(): void {
        this.filterName.set('');
        this.filterDescription.set('');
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
        const error = err as { error?: { message?: string } | string[] | string; message?: string };
        if (error.error) {
            if (Array.isArray(error.error)) {
                return error.error.join(', ');
            }
            if (typeof error.error === 'string') {
                return error.error;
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

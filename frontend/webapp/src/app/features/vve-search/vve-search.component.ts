import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { VveService } from '../../core/services/vve.service';
import {
    VesselVisitExecutionDto,
    VveFilters,
    ExecutionStatus,
    RecordBerthRequest
} from '../../api/models/vve.models';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { UpdateOperationsDialogComponent } from './update-operations-dialog/update-operations-dialog.component';
import { ComparisonDialogComponent } from './comparison-dialog/comparison-dialog.component';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
    lucideSearch,
    lucideX,
    lucideRefreshCw,
    lucideChevronLeft,
    lucideChevronRight,
    lucideFilter,
    lucideEdit,
    lucideAnchor,
    lucideSettings,
    lucideClock
} from '@ng-icons/lucide';

/**
 * VVE Search Component
 * US 4.1.10 - Search and list Vessel Visit Executions
 * Refactored to use Spartan UI and Signals
 */
@Component({
    selector: 'app-vve-search',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        UpdateOperationsDialogComponent,
        ComparisonDialogComponent,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmIconImports,
        ...HlmSelectImports,
        ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucideSearch,
            lucideX,
            lucideRefreshCw,
            lucideChevronLeft,
            lucideChevronRight,
            lucideFilter,
            lucideEdit,
            lucideAnchor,
            lucideSettings,
            lucideClock
        })
    ],
    templateUrl: './vve-search.component.html',
    styleUrls: ['./vve-search.component.scss']
})
export class VveSearchComponent implements OnInit {
    private vveService = inject(VveService);
    private listDocksUseCase = inject(ListDocksUseCase);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Docks for dropdown
    docks = signal<Dock[]>([]);
    docksLoading = signal(false);

    // Filter signals
    vesselIdInput = signal('');
    arrivalAfterInput = signal('');
    arrivalBeforeInput = signal('');
    statusInput = signal<ExecutionStatus | ''>('');

    // State signals
    executions = signal<VesselVisitExecutionDto[]>([]);
    loading = signal(false);
    error = signal<string | null>(null);

    // Pagination signals
    currentPage = signal(1);
    pageSize = signal(10);
    totalRecords = signal(0);
    totalPages = signal(0);

    // Selection and modal signals (US 4.1.8)
    selectedVve = signal<VesselVisitExecutionDto | null>(null);
    showUpdateModal = signal(false);
    updateLoading = signal(false);
    arrivalTimeInput = signal('');
    dockIdInput = signal('');
    updateError = signal<string | null>(null);
    updateSuccess = signal<string | null>(null);

    // Dock discrepancy warning modal
    discrepancyWarning = signal<string | null>(null);
    discrepancyPlannedDock = signal<string | null>(null);
    discrepancyActualDock = signal<string | null>(null);

    // US 4.1.9: Update Operations modal
    showOperationsModal = signal(false);

    // Comparison modal
    showComparisonModal = signal(false);

    pageSizeOptions = [5, 10, 20, 50];

    // Status options for template
    statusOptions = [
        { value: ExecutionStatus.IN_PROGRESS, label: 'In Progress' },
        { value: ExecutionStatus.COMPLETED, label: 'Completed' },
        { value: ExecutionStatus.CANCELLED, label: 'Cancelled' }
    ];

    // Computed page info
    pageInfo = computed(() => {
        const total = this.totalRecords();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = total === 0 ? 0 : Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.search();
        this.loadDocks();
    }

    /**
     * Perform search with current filters
     */
    search(): void {
        this.loading.set(true);
        this.error.set(null);

        // Build filters
        const filters: VveFilters = {};
        if (this.vesselIdInput().trim()) {
            filters.vesselId = this.vesselIdInput().trim();
        }
        if (this.arrivalAfterInput()) {
            filters.arrivalAfter = new Date(this.arrivalAfterInput()).toISOString();
        }
        if (this.arrivalBeforeInput()) {
            filters.arrivalBefore = new Date(this.arrivalBeforeInput()).toISOString();
        }
        if (this.statusInput()) {
            filters.status = this.statusInput() as ExecutionStatus;
        }

        this.vveService.searchVVEs(filters, this.currentPage(), this.pageSize())
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (response) => {
                    this.executions.set(response.data);
                    this.totalPages.set(response.pagination.totalPages);
                    this.totalRecords.set(response.pagination.total);
                },
                error: (err) => {
                    console.error('Error searching VVEs:', err);
                    this.error.set('Failed to load vessel visit executions. Please try again.');
                }
            });
    }

    /**
     * Clear all filters and reset search
     */
    clearFilters(): void {
        this.vesselIdInput.set('');
        this.arrivalAfterInput.set('');
        this.arrivalBeforeInput.set('');
        this.statusInput.set('');
        this.currentPage.set(1);
        this.search();
    }

    /**
     * Pagination: go to previous page
     */
    prevPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
            this.search();
        }
    }

    /**
     * Pagination: go to next page
     */
    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
            this.search();
        }
    }

    /**
     * Pagination: go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
            this.search();
        }
    }

    /**
     * Handle page size change
     */
    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
        this.search();
    }

    /**
     * Format duration in seconds to human-readable format
     */
    formatDuration(seconds: number | null): string {
        if (seconds === null) return 'N/A';

        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    /**
     * Format delay with sign (+ for late, - for early)
     */
    formatDelay(seconds: number | null): string {
        if (seconds === null) return 'N/A';

        const sign = seconds >= 0 ? '+' : '';
        return `${sign}${this.formatDuration(Math.abs(seconds))}`;
    }

    /**
     * Get status badge class
     */
    getStatusClass(status: ExecutionStatus): string {
        switch (status) {
            case ExecutionStatus.COMPLETED:
                return 'bg-green-100 text-green-800';
            case ExecutionStatus.IN_PROGRESS:
                return 'bg-blue-100 text-blue-800';
            case ExecutionStatus.CANCELLED:
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    // === US 4.1.8: Berth & Dock Update ===

    /**
     * Select a VVE row
     */
    selectVve(vve: VesselVisitExecutionDto): void {
        if (this.selectedVve()?.id === vve.id) {
            this.selectedVve.set(null);
        } else {
            this.selectedVve.set(vve);
        }
    }

    /**
     * Check if VVE is selected
     */
    isSelected(vve: VesselVisitExecutionDto): boolean {
        return this.selectedVve()?.id === vve.id;
    }

    /**
     * Open update modal for selected VVE
     */
    openUpdateModal(): void {
        const vve = this.selectedVve();
        if (!vve) return;

        // Pre-fill with existing values if available
        this.arrivalTimeInput.set(vve.actualArrival ? vve.actualArrival.slice(0, 16) : '');
        this.dockIdInput.set(vve.actualDockId || '');
        this.updateError.set(null);
        this.updateSuccess.set(null);
        this.showUpdateModal.set(true);

    }

    /**
     * Load available docks for dropdown
     */
    private loadDocks(): void {
        this.docksLoading.set(true);
        this.listDocksUseCase.execute()
            .pipe(finalize(() => this.docksLoading.set(false)))
            .subscribe({
                next: (docks) => {
                    this.docks.set(docks);
                },
                error: (err) => {
                    console.error('Error loading docks:', err);
                }
            });
    }

    /**
     * Close update modal
     */
    closeUpdateModal(): void {
        this.showUpdateModal.set(false);
        this.updateError.set(null);
        this.updateSuccess.set(null);
    }

    /**
     * Submit berth and dock update
     */
    submitBerthDockUpdate(): void {
        const vve = this.selectedVve();
        if (!vve) return;

        const arrivalTime = this.arrivalTimeInput();
        const dockId = this.dockIdInput().trim();

        if (!arrivalTime || !dockId) {
            this.updateError.set('Both arrival time and dock ID are required.');
            return;
        }

        this.updateLoading.set(true);
        this.updateError.set(null);

        const request: RecordBerthRequest = {
            arrivalTime: new Date(arrivalTime).toISOString(),
            dockId
        };

        this.vveService.recordBerthAndDock(vve.id, request)
            .pipe(finalize(() => this.updateLoading.set(false)))
            .subscribe({
                next: (updated) => {
                    console.log('API Response:', updated);
                    console.log('dockDiscrepancyWarning:', updated.dockDiscrepancyWarning);
                    if (updated.dockDiscrepancyWarning && updated.plannedDockId) {
                        // Show persistent discrepancy warning modal with dock IDs for translation
                        console.log('Setting discrepancy warning:', updated.dockDiscrepancyWarning);
                        this.discrepancyWarning.set(updated.dockDiscrepancyWarning);
                        this.discrepancyPlannedDock.set(updated.plannedDockId);
                        this.discrepancyActualDock.set(updated.actualDockId);
                    }
                    this.updateSuccess.set(this.t.translate('update_success'));
                    // Refresh the list to show changes
                    this.search();
                    // Close update modal (but not discrepancy warning)
                    this.showUpdateModal.set(false);
                },
                error: (err) => {
                    console.error('Error updating berth/dock:', err);
                    this.updateError.set(err.error?.message || this.t.translate('update_error'));
                }
            });
    }

    /**
     * Dismiss discrepancy warning modal
     */
    dismissDiscrepancyWarning(): void {
        this.discrepancyWarning.set(null);
    }

    // === US 4.1.9: Update Operations ===

    /**
     * Open operations update modal for selected VVE
     */
    openOperationsModal(): void {
        const vve = this.selectedVve();
        if (!vve || vve.status !== ExecutionStatus.IN_PROGRESS) return;
        this.showOperationsModal.set(true);
    }

    /**
     * Handle operations modal close
     */
    onOperationsModalClosed(result: { updated: boolean }): void {
        this.showOperationsModal.set(false);
        if (result.updated) {
            this.search(); // Refresh list if changes were made
            // Re-select the VVE to update the view
            setTimeout(() => {
                const updatedVve = this.executions().find(e => e.id === this.selectedVve()?.id);
                if (updatedVve) {
                    this.selectedVve.set(updatedVve);
                }
            }, 500); // Small delay to ensure list is refreshed
        }
    }

    // === Comparison Feature ===

    /**
     * Open comparison dialog for selected VVE
     */
    openComparisonModal(): void {
        const vve = this.selectedVve();
        if (!vve || (!vve.operationPlanId && !vve.notificationId)) return;
        this.showComparisonModal.set(true);
    }

    /**
     * Handle comparison modal close
     */
    onComparisonModalClosed(): void {
        this.showComparisonModal.set(false);
    }
}

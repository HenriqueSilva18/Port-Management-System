import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { VveService } from '../../core/services/vve.service';
import {
    VesselVisitExecutionDto,
    VveFilters,
    ExecutionStatus,
    RecordBerthRequest,
    UpdateVveRequest
} from '../../api/models/vve.models';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { UpdateOperationsDialogComponent } from './update-operations-dialog/update-operations-dialog.component';
import { ComparisonDialogComponent } from './comparison-dialog/comparison-dialog.component';
import { AuthService } from '@app/core/auth.service';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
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
    lucideClock,
    lucideTrash2,
    lucideCheckCircle,
    lucideFileDiff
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
        ...HlmDialogImports,
        ...BrnSelectImports,
        ...BrnDialogImports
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
            lucideClock,
            lucideTrash2,
            lucideCheckCircle,
            lucideFileDiff
        })
    ],
    templateUrl: './vve-search.component.html',
    styleUrls: ['./vve-search.component.scss']
})
export class VveSearchComponent implements OnInit {
    private vveService = inject(VveService);
    private listDocksUseCase = inject(ListDocksUseCase);
    private authService = inject(AuthService);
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
    successMessage = signal<string | null>(null);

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

    // Delete modal
    formSubmitting = signal(false);
    showDeleteModal = signal(false);


    // Resolve VVE
    departureTimeInput = signal('');

    // Edit dialog delay calculations (matching create dialog)
    editArrivalDelay = signal<number | null>(null);
    editDepartureDelay = signal<number | null>(null);
    editTotalDelay = signal<number | null>(null);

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

    // Check if user is admin
    isAdmin = computed(() => {
        const role = this.authService.internalRole();
        return role?.toUpperCase() === 'ADMIN';
    });

    /**
     * Check if VVE is completed (handles different status formats from backend)
     */
    isCompleted(vve: VesselVisitExecutionDto): boolean {
        const status = vve.status?.toString().toUpperCase();
        return status === 'COMPLETED' || status === ExecutionStatus.COMPLETED;
    }

    ngOnInit(): void {
        this.search();
        this.loadDocks();
    }

    /**
     * Check if VVE can be edited (not completed)
     */
    canEdit(vve: VesselVisitExecutionDto): boolean {
        return vve.status !== ExecutionStatus.COMPLETED;
    }

    /**
     * Check if VVE can be deleted
     * Admin can delete any VVE (including completed)
     * Non-admin can only delete non-completed VVEs
     */
    canDelete(vve: VesselVisitExecutionDto): boolean {
        if (this.isAdmin()) {
            return true; // Admin can delete any VVE
        }
        return vve.status !== ExecutionStatus.COMPLETED; // Non-admin cannot delete completed
    }

    /**
     * Perform search with current filters
     */
    search(): void {
        this.loading.set(true);
        this.error.set(null);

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
                    // Debug: log status values to identify format issues
                    console.log('[VVE Search] Loaded VVEs:', response.data.map(v => ({ id: v.id, status: v.status, statusType: typeof v.status })));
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
     * Get status badge class (handles different status formats from backend)
     */
    getStatusClass(status: ExecutionStatus | string): string {
        const normalizedStatus = status?.toString().toUpperCase();
        switch (normalizedStatus) {
            case 'COMPLETED':
            case ExecutionStatus.COMPLETED:
                return 'bg-green-100 text-green-800';
            case 'IN_PROGRESS':
            case ExecutionStatus.IN_PROGRESS:
                return 'bg-blue-100 text-blue-800';
            case 'CANCELLED':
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
     * Open edit dialog for a VVE
     */
    openEditDialog(vve: VesselVisitExecutionDto): void {
        this.selectedVve.set(vve);
        this.arrivalTimeInput.set(vve.actualArrival ? vve.actualArrival.slice(0, 16) : '');
        this.departureTimeInput.set(vve.actualDeparture ? vve.actualDeparture.slice(0, 16) : '');
        this.dockIdInput.set(vve.actualDockId || '');
        this.updateError.set(null);
        this.updateSuccess.set(null);
        this.showUpdateModal.set(true);

        // Calculate initial delays
        this.calculateEditDelays();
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



    /**
     * Open delete dialog for a VVE
     */
    openDeleteDialog(vve: VesselVisitExecutionDto): void {
        this.selectedVve.set(vve);
        this.error.set(null);
        this.showDeleteModal.set(true);
    }

    /**
     * Submit delete
     */
    submitDelete(): void {
        const vve = this.selectedVve();
        if (!vve) return;

        this.formSubmitting.set(true);
        this.error.set(null);

        this.vveService.deleteVVE(vve.id)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('vve_deleted_success') || 'VVE deleted successfully');
                    this.showDeleteModal.set(false);
                    this.search();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting VVE:', err);
                    this.error.set(err.error?.message || this.t.translate('vve_delete_error') || 'Failed to delete VVE');
                }
            });
    }

    /**
     * Update a VVE (for dialog context)
     */
    onUpdate(ctx: { close: () => void }): void {
        const vve = this.selectedVve();
        if (!vve) return;

        const arrivalTime = this.arrivalTimeInput();
        const departureTime = this.departureTimeInput();
        const dockId = this.dockIdInput().trim();

        if (!arrivalTime) {
            this.updateError.set(this.t.translate('arrival_time_required') || 'Arrival time is required.');
            return;
        }

        if (!dockId) {
            this.updateError.set(this.t.translate('dock_required') || 'Dock ID is required.');
            return;
        }

        this.updateLoading.set(true);
        this.updateError.set(null);

        // Recalculate delays to ensure we have the latest values based on inputs
        this.calculateEditDelays();

        const request: UpdateVveRequest = {
            actualArrival: new Date(arrivalTime).toISOString(),
            actualDeparture: departureTime ? new Date(departureTime).toISOString() : undefined,
            actualDockId: dockId,
            status: departureTime ? ExecutionStatus.COMPLETED : ExecutionStatus.IN_PROGRESS,
            // Include calculated delay fields
            arrivalDelay: this.editArrivalDelay(),
            departureDelay: this.editDepartureDelay(),
            totalDelay: this.editTotalDelay(),
            expectedArrival: vve.expectedArrival,
            expectedDeparture: vve.expectedDeparture
        };

        this.vveService.updateVVE(vve.id, request)
            .pipe(finalize(() => this.updateLoading.set(false)))
            .subscribe({
                next: (updated) => {
                    if (updated.dockDiscrepancyWarning && updated.plannedDockId) {
                        this.discrepancyWarning.set(updated.dockDiscrepancyWarning);
                        this.discrepancyPlannedDock.set(updated.plannedDockId);
                        this.discrepancyActualDock.set(updated.actualDockId);
                    }
                    this.search();
                    ctx.close();
                },
                error: (err) => {
                    console.error('Error updating VVE:', err);
                    this.updateError.set(err.error?.message || this.t.translate('update_error'));
                }
            });
    }

    /**
     * Delete a VVE (for dialog context)
     */
    onDelete(ctx: { close: () => void }): void {
        this.submitDelete();
        ctx.close();
    }

    /**
     * Open operations dialog for a VVE
     */
    openOperationsDialogForVve(vve: VesselVisitExecutionDto): void {
        this.selectedVve.set(vve);
        this.showOperationsModal.set(true);
    }

    /**
     * Open comparison dialog for a VVE
     */
    openComparisonDialogForVve(vve: VesselVisitExecutionDto): void {
        this.selectedVve.set(vve);
        this.showComparisonModal.set(true);
    }

    // === US 4.1.11: Completion Logic ===

    showCompleteModal = signal(false);
    completeLoading = signal(false);
    completeError = signal<string | null>(null);
    unberthTimeInput = signal('');

    openCompleteDialog(vve: VesselVisitExecutionDto): void {
        this.selectedVve.set(vve);
        this.unberthTimeInput.set('');
        this.departureTimeInput.set('');
        this.completeError.set(null);
        this.showCompleteModal.set(true);
    }

    closeCompleteModal(): void {
        this.showCompleteModal.set(false);
        this.completeError.set(null);
    }

    submitComplete(): void {
        const vve = this.selectedVve();
        if (!vve) return;

        const unberthTime = this.unberthTimeInput();
        const departureTime = this.departureTimeInput();

        if (!unberthTime || !departureTime) {
            this.completeError.set(this.t.translate('unberth_departure_required') || 'Both unberth and departure times are required.');
            return;
        }

        // Validate unberth < departure
        if (new Date(unberthTime) > new Date(departureTime)) {
            this.completeError.set(this.t.translate('unberth_before_departure_error') || 'Unberth time cannot be after departure time.');
            return;
        }

        this.completeLoading.set(true);
        this.completeError.set(null);

        const request: any = {
            unberthTime: new Date(unberthTime).toISOString(),
            departureTime: new Date(departureTime).toISOString()
        };

        this.vveService.completeVVE(vve.id, request)
            .pipe(finalize(() => this.completeLoading.set(false)))
            .subscribe({
                next: (updated) => {
                    this.updateSuccess.set(this.t.translate('complete_success') || 'VVE completed successfully');
                    this.search(); // Refresh list
                    this.closeCompleteModal();
                },
                error: (err) => {
                    console.error('Error completing VVE:', err);
                    this.completeError.set(err.error?.message || this.t.translate('complete_error'));
                }
            });
    }



    // === Delay Display Methods (vve-delay-display feature) ===

    /**
     * Format delay value for display (Requirements 4.2)
     * @param delayMinutes - Delay in minutes
     * @returns Formatted string (e.g., "+30 min", "-15 min", "N/A")
     */
    formatDelayDisplay(delayMinutes: number | null | undefined): string {
        if (delayMinutes === null || delayMinutes === undefined) {
            return 'N/A';
        }
        if (delayMinutes === 0) {
            return '0 min';
        }
        const sign = delayMinutes > 0 ? '+' : '';
        return `${sign}${delayMinutes} min`;
    }

    /**
     * Get CSS class for delay badge based on value (Requirements 4.3, 4.4, 4.5)
     * @param delayMinutes - Delay in minutes
     * @param tolerance - Tolerance in minutes (default: 5)
     * @returns CSS class string
     */
    getDelayClass(delayMinutes: number | null | undefined, tolerance: number = 5): string {
        if (delayMinutes === null || delayMinutes === undefined) {
            return 'bg-gray-100 text-gray-600';
        }
        if (delayMinutes > tolerance) {
            return 'bg-red-100 text-red-700'; // Late
        }
        if (delayMinutes < -tolerance) {
            return 'bg-green-100 text-green-700'; // Early
        }
        return 'bg-gray-100 text-gray-600'; // Neutral (within tolerance)
    }

    /**
     * Get text color class for delay in tooltip (Requirements 5.2, 5.3)
     * @param delayMinutes - Delay in minutes
     * @returns CSS class string for text color
     */
    getDelayTextClass(delayMinutes: number | null | undefined): string {
        if (delayMinutes === null || delayMinutes === undefined) {
            return 'text-gray-400';
        }
        if (delayMinutes > 5) {
            return 'text-red-400'; // Late
        }
        if (delayMinutes < -5) {
            return 'text-green-400'; // Early
        }
        return 'text-white'; // Neutral
    }

    /**
     * Get tooltip text for delay column showing breakdown of arrival and departure delays
     * @param vve - The VVE execution
     * @returns Tooltip text string
     */
    getDelayTooltip(vve: VesselVisitExecutionDto): string {
        const arrivalText = vve.arrivalDelay !== null && vve.arrivalDelay !== undefined
            ? this.formatDelayDisplay(vve.arrivalDelay)
            : 'N/A';
        const departureText = vve.departureDelay !== null && vve.departureDelay !== undefined
            ? this.formatDelayDisplay(vve.departureDelay)
            : 'N/A';

        return `${this.t.translate('arrival_delay') || 'Arrival Delay'}: ${arrivalText}\n${this.t.translate('departure_delay') || 'Departure Delay'}: ${departureText}`;
    }

    /**
     * Calculate delays for edit dialog in real-time
     */
    calculateEditDelays(): void {
        const vve = this.selectedVve();
        if (!vve) {
            this.editArrivalDelay.set(null);
            this.editDepartureDelay.set(null);
            this.editTotalDelay.set(null);
            return;
        }

        const actualArrivalStr = this.arrivalTimeInput();
        const actualDepartureStr = this.departureTimeInput();

        // Calculate arrival delay
        if (actualArrivalStr && vve.expectedArrival) {
            const actualArrival = new Date(actualArrivalStr);
            const expectedArrival = new Date(vve.expectedArrival);
            if (!isNaN(actualArrival.getTime()) && !isNaN(expectedArrival.getTime())) {
                const delayMs = actualArrival.getTime() - expectedArrival.getTime();
                const delayMinutes = Math.round(delayMs / (1000 * 60));
                this.editArrivalDelay.set(delayMinutes);
            } else {
                this.editArrivalDelay.set(null);
            }
        } else {
            this.editArrivalDelay.set(null);
        }

        // Calculate departure delay
        if (actualDepartureStr && vve.expectedDeparture) {
            const actualDeparture = new Date(actualDepartureStr);
            const expectedDeparture = new Date(vve.expectedDeparture);
            if (!isNaN(actualDeparture.getTime()) && !isNaN(expectedDeparture.getTime())) {
                const delayMs = actualDeparture.getTime() - expectedDeparture.getTime();
                const delayMinutes = Math.round(delayMs / (1000 * 60));
                this.editDepartureDelay.set(delayMinutes);
            } else {
                this.editDepartureDelay.set(null);
            }
        } else {
            this.editDepartureDelay.set(null);
        }

        // Calculate total delay
        // Calculate total delay
        const arrival = this.editArrivalDelay();
        const departure = this.editDepartureDelay();
        if (arrival !== null) {
            // If departure is set (not null), sum it. Otherwise just use arrival delay.
            const total = arrival + (departure ?? 0);
            this.editTotalDelay.set(total);
        } else {
            this.editTotalDelay.set(null);
        }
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
     * Get CSS class for delay indicator based on value
     */
    getDelayClassName(minutes: number, tolerance: number = 5): string {
        if (minutes > tolerance) return 'delay-late';
        if (minutes < -tolerance) return 'delay-early';
        return 'delay-neutral';
    }
}

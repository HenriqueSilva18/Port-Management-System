/**
 * Operation Plans List Component
 * Main page for viewing and managing operation plans
 * User Story 4.1.2 & 4.1.3 - Using Spartan UI Components
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
    lucidePlus, lucideEye, lucideCalendar, lucideChevronLeft, lucideChevronRight,
    lucideRefreshCw, lucideArrowLeft, lucideAlertTriangle, lucideFilter, lucideX,
    lucideSearch, lucideArrowUpDown, lucideArrowUp, lucideArrowDown, lucideEdit
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { PlanningService, SearchPlansParams } from '@app/core/services/planning.service';
import { OperationPlan, PlanStatus, OperationStatus, PaginatedPlansResponse } from '@app/domain/models/operation-plan/operation-plan.model';
import { GeneratePlanDialogComponent } from './generate-plan-dialog/generate-plan-dialog.component';
import { ViewPlanDialogComponent } from './view-plan-dialog/view-plan-dialog.component';
import { EditPlanDialogComponent } from './edit-plan-dialog/edit-plan-dialog.component';

@Component({
    selector: 'app-operation-plans-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmDialogImports,
        ...HlmPaginationImports,
        ...HlmIconImports,
        ...BrnDialogImports,
        ...HlmSelectImports,
        ...BrnSelectImports,
        GeneratePlanDialogComponent,
        ViewPlanDialogComponent,
        EditPlanDialogComponent
    ],
    providers: [
        provideIcons({
            lucidePlus, lucideEye, lucideCalendar, lucideChevronLeft, lucideChevronRight,
            lucideRefreshCw, lucideArrowLeft, lucideAlertTriangle, lucideFilter, lucideX,
            lucideSearch, lucideArrowUpDown, lucideArrowUp, lucideArrowDown, lucideEdit
        })
    ],
    templateUrl: './operation-plans-list.component.html',
    styleUrls: ['./operation-plans-list.component.scss']
})
export class OperationPlansListComponent implements OnInit {
    // Injections
    private planningService = inject(PlanningService);
    private location = inject(Location);
    private router = inject(Router);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State signals
    plans = signal<OperationPlan[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);
    dialogOpen = signal(false);
    viewDialogOpen = signal(false);
    selectedPlan = signal<OperationPlan | null>(null);

    // Filter signals (User Story 4.1.3)
    showFilters = signal(false);
    // API filters (require button click to reload)
    filterStartDate = signal('');
    filterEndDate = signal('');
    filterVesselIMO = signal('');
    // Dynamic filters (update table live as user types/selects)
    // Dynamic filters (update table live as user types/selects)
    filterVesselName = signal('');
    filterSelectedNotifications = signal<string[]>([]); // Changed to array for dropdown
    filterSelectedDocks = signal<string[]>([]); // New Dock filter
    filterSelectedCranes = signal<string[]>([]);
    filterSelectedStaff = signal<string[]>([]);

    // Dropdown visibility signals
    showNotificationFilter = signal(false);
    showDockFilter = signal(false);
    showCraneFilter = signal(false);
    showStaffFilter = signal(false);
    filterStatuses = signal<string[]>([]);
    sortBy = signal<'startTime' | 'createdAt' | 'vesselName' | 'delay'>('createdAt');
    sortOrder = signal<'asc' | 'desc'>('desc');

    // Available status options (matches backend OperationStatus enum)
    statusOptions: OperationStatus[] = ['TO_START_NO_DELAY', 'TO_START_DELAYED', 'STARTED', 'COMPLETE'];

    // Computed: available cranes from loaded plans
    availableCranes = computed(() => {
        const cranes = new Set<string>();
        this.rawPlans.forEach(plan => {
            plan.operations?.forEach(op => {
                if (op.assignedCrane) cranes.add(op.assignedCrane);
            });
        });
        return Array.from(cranes).sort();
    });

    // Computed: available staff from loaded plans
    availableStaff = computed(() => {
        const staff = new Set<string>();
        this.rawPlans.forEach(plan => {
            plan.operations?.forEach(op => {
                op.assignedStaff?.forEach(s => staff.add(s));
            });
        });
        return Array.from(staff).sort();
    });

    // Computed: available docks from loaded plans
    availableDocks = computed(() => {
        const docks = new Set<string>();
        this.rawPlans.forEach(plan => {
            if (plan.vesselInfo?.assignedDock) {
                docks.add(plan.vesselInfo.assignedDock);
            }
        });
        return Array.from(docks).sort();
    });

    // Computed: available notifications from loaded plans
    availableNotifications = computed(() => {
        const notifications = new Set<string>();
        this.rawPlans.forEach(plan => {
            if (plan.notificationId) {
                notifications.add(plan.notificationId);
            }
        });
        return Array.from(notifications).sort();
    });

    // Pagination
    currentPage = signal(1);
    pageSize = signal(10);
    totalRecords = signal(0);
    totalPages = signal(0);
    pageSizeOptions = [5, 10, 20, 50];

    // Computed: check if any filters are active
    hasActiveFilters = computed(() =>
        this.filterStartDate() !== '' ||
        this.filterEndDate() !== '' ||
        this.filterSelectedNotifications().length > 0 ||
        this.filterVesselName() !== '' ||
        this.filterVesselIMO() !== '' ||
        this.filterSelectedDocks().length > 0 ||
        this.filterSelectedCranes().length > 0 ||
        this.filterSelectedStaff().length > 0 ||
        this.filterStatuses().length > 0
    );

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.totalRecords();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    // Computed: paginated plans for display
    paginatedPlans = computed(() => {
        const plans = this.plans();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        const end = start + size;
        return plans.slice(start, end);
    });

    // Computed: page numbers for pagination
    pageNumbers = computed(() => {
        const total = this.totalPages();
        const current = this.currentPage();
        const pages: number[] = [];
        // Show context around current page
        for (let i = 1; i <= total; i++) {
            if (i === 1 || i === total || (i >= current - 1 && i <= current + 1)) {
                pages.push(i);
            }
        }
        return pages;
    });

    ngOnInit(): void {
        this.loadPlans();
    }

    // Cached raw plans from API (before client-side filtering)
    private rawPlans: OperationPlan[] = [];

    /**
     * Load operation plans from backend
     * Only date and vesselIMO are sent to API
     */
    loadPlans(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        // Build search params - only date and vesselIMO go to API
        const params: SearchPlansParams = {
            page: 1, // Always fetch first page from API (Client-side pagination)
            limit: 100, // Fetch more to filter client-side
        };

        const startDate = this.filterStartDate();
        const endDate = this.filterEndDate();

        // Client-side date validation (User Story 4.1.3)
        if (startDate && endDate && startDate > endDate) {
            this.loading.set(false);
            this.errorMessage.set(this.t.translate('date_range_invalid'));
            return;
        }

        // Only these filters go to API
        if (startDate) {
            params.startDate = startDate;
        }
        if (endDate) {
            params.endDate = endDate;
        }
        if (this.filterVesselIMO()) {
            params.vesselIMO = this.filterVesselIMO();
        }

        this.planningService.searchPlans(params)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (response: PaginatedPlansResponse) => {
                    this.rawPlans = response.data || [];
                    this.applyLocalFilters();
                },
                error: (err: unknown) => {
                    console.error('Error loading plans:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    this.plans.set([]);
                }
            });
    }

    /**
     * Apply filters and sorting locally without API call (US 4.1.3)
     */
    applyLocalFilters(): void {
        let filteredPlans = [...this.rawPlans];

        // Apply client-side filters
        filteredPlans = this.applyClientSideFilters(filteredPlans);

        // Apply client-side sorting
        filteredPlans = this.applyClientSideSorting(filteredPlans);

        this.plans.set(filteredPlans);
        this.totalRecords.set(filteredPlans.length);
        this.totalPages.set(Math.ceil(filteredPlans.length / this.pageSize()));
    }

    /**
     * Apply client-side filters (US 4.1.3)
     */
    private applyClientSideFilters(plans: OperationPlan[]): OperationPlan[] {
        let result = plans;

        // Filter by selected notifications
        const selectedNotifications = this.filterSelectedNotifications();
        if (selectedNotifications.length > 0) {
            result = result.filter(p => p.notificationId && selectedNotifications.includes(p.notificationId));
        }

        // Filter by vessel name (partial match)
        if (this.filterVesselName()) {
            const filterValue = this.filterVesselName().toLowerCase();
            result = result.filter(p => p.vesselInfo?.name?.toLowerCase().includes(filterValue));
        }

        // Filter by selected docks
        const selectedDocks = this.filterSelectedDocks();
        if (selectedDocks.length > 0) {
            result = result.filter(p => p.vesselInfo?.assignedDock && selectedDocks.includes(p.vesselInfo.assignedDock));
        }

        // Filter by selected cranes
        const selectedCranes = this.filterSelectedCranes();
        if (selectedCranes.length > 0) {
            result = result.filter(p => {
                return p.operations?.some(op =>
                    op.assignedCrane && selectedCranes.includes(op.assignedCrane)
                );
            });
        }

        // Filter by selected staff
        const selectedStaff = this.filterSelectedStaff();
        if (selectedStaff.length > 0) {
            result = result.filter(p => {
                return p.operations?.some(op =>
                    op.assignedStaff?.some(s => selectedStaff.includes(s))
                );
            });
        }

        // Filter by statuses
        if (this.filterStatuses().length > 0) {
            result = result.filter(p => this.filterStatuses().includes(p.status));
        }

        return result;
    }

    /**
     * Apply client-side sorting (US 4.1.3)
     */
    private applyClientSideSorting(plans: OperationPlan[]): OperationPlan[] {
        const sortField = this.sortBy();
        const sortOrder = this.sortOrder();
        const multiplier = sortOrder === 'asc' ? 1 : -1;

        return [...plans].sort((a, b) => {
            switch (sortField) {
                case 'vesselName':
                    const nameA = a.vesselInfo?.name || '';
                    const nameB = b.vesselInfo?.name || '';
                    return nameA.localeCompare(nameB) * multiplier;
                case 'startTime':
                    const startA = a.operations?.[0]?.startTime || '';
                    const startB = b.operations?.[0]?.startTime || '';
                    return startA.localeCompare(startB) * multiplier;
                case 'delay':
                    const delayA = a.delay || 0;
                    const delayB = b.delay || 0;
                    return (delayA - delayB) * multiplier;
                case 'createdAt':
                default:
                    return a.createdAt.localeCompare(b.createdAt) * multiplier;
            }
        });
    }

    /**
     * Toggle filter panel visibility
     */
    toggleFilters(): void {
        this.showFilters.set(!this.showFilters());
    }

    /**
     * Apply filters without API call (uses cached plans)
     */
    applyFilters(): void {
        this.currentPage.set(1);
        this.applyLocalFilters();
    }

    /**
     * Clear all filters
     */
    clearFilters(): void {
        this.filterStartDate.set('');
        this.filterEndDate.set('');
        this.filterSelectedNotifications.set([]);
        this.filterVesselName.set('');
        this.filterVesselIMO.set('');
        this.filterSelectedDocks.set([]);
        this.filterSelectedCranes.set([]);
        this.filterSelectedStaff.set([]);
        this.filterStatuses.set([]);
        this.currentPage.set(1);
        this.loadPlans(); // Full reload when clearing filters
    }

    /**
     * Toggle status in filter
     */
    toggleStatusFilter(status: string): void {
        const current = this.filterStatuses();
        if (current.includes(status)) {
            this.filterStatuses.set(current.filter(s => s !== status));
        } else {
            this.filterStatuses.set([...current, status]);
        }
        this.applyLocalFilters(); // Live filter update
    }

    /**
     * Toggle crane in filter (live update)
     */
    toggleCraneFilter(crane: string): void {
        const current = this.filterSelectedCranes();
        if (current.includes(crane)) {
            this.filterSelectedCranes.set(current.filter(c => c !== crane));
        } else {
            this.filterSelectedCranes.set([...current, crane]);
        }
        this.applyLocalFilters();
    }

    /**
     * Toggle staff in filter (live update)
     */
    toggleStaffFilter(staff: string): void {
        const current = this.filterSelectedStaff();
        if (current.includes(staff)) {
            this.filterSelectedStaff.set(current.filter(s => s !== staff));
        } else {
            this.filterSelectedStaff.set([...current, staff]);
        }
        this.applyLocalFilters();
    }

    /**
     * Live filter vessel name (debounced)
     */
    onVesselNameChange(value: string): void {
        this.filterVesselName.set(value);
        this.applyLocalFilters();
    }

    /**
     * Toggle dock in filter (live update)
     */
    toggleDockFilter(dock: string): void {
        const current = this.filterSelectedDocks();
        if (current.includes(dock)) {
            this.filterSelectedDocks.set(current.filter(d => d !== dock));
        } else {
            this.filterSelectedDocks.set([...current, dock]);
        }
        this.applyLocalFilters();
    }

    /**
     * Toggle notification in filter (live update)
     */
    toggleNotificationFilter(id: string): void {
        const current = this.filterSelectedNotifications();
        if (current.includes(id)) {
            this.filterSelectedNotifications.set(current.filter(n => n !== id));
        } else {
            this.filterSelectedNotifications.set([...current, id]);
        }
        this.applyLocalFilters();
    }

    /**
     * Toggle sort column (US 4.1.3)
     */
    toggleSort(column: 'startTime' | 'createdAt' | 'vesselName' | 'delay'): void {
        if (this.sortBy() === column) {
            // Toggle order
            this.sortOrder.set(this.sortOrder() === 'asc' ? 'desc' : 'asc');
        } else {
            // New column, default to ascending
            this.sortBy.set(column);
            this.sortOrder.set('asc');
        }
        this.applyLocalFilters(); // Local sorting, no API call
    }

    /**
     * Get sort icon for column
     */
    getSortIcon(column: 'startTime' | 'createdAt' | 'vesselName' | 'delay'): string {
        if (this.sortBy() !== column) {
            return 'lucideArrowUpDown';
        }
        return this.sortOrder() === 'asc' ? 'lucideArrowUp' : 'lucideArrowDown';
    }

    /**
     * Format delay in minutes to human-readable string (e.g., "5h30min" or "45min")
     */
    formatDelay(delayMinutes: number): string {
        if (delayMinutes === 0) return '0min';
        const hours = Math.floor(delayMinutes / 60);
        const mins = delayMinutes % 60;
        if (hours === 0) return `${mins}min`;
        if (mins === 0) return `${hours}h`;
        return `${hours}h${mins}min`;
    }

    /**
     * Go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
            // No loadPlans() call - client side navigation
        }
    }

    /**
     * Go to previous page
     */
    previousPage(): void {
        if (this.currentPage() > 1) {
            this.goToPage(this.currentPage() - 1);
        }
    }

    /**
     * Go to next page
     */
    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.goToPage(this.currentPage() + 1);
        }
    }

    /**
     * Handle page size change
     */
    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
        this.applyLocalFilters(); // Recalculate totals
    }

    /**
     * Navigate back
     */
    onBack(): void {
        this.location.back();
    }

    /**
     * Refresh the list
     */
    onRefresh(): void {
        this.loadPlans();
    }

    /**
     * Navigate to Missing Plans page
     */
    onCheckMissing(): void {
        this.router.navigate(['/operation-plans/missing']);
    }

    /**
     * Handle dialog close
     */
    onDialogClose(result: { saved: boolean; planId?: string } | undefined): void {
        this.dialogOpen.set(false);
        if (result?.saved) {
            this.successMessage.set(this.t.translate('plan_saved_success'));
            this.loadPlans();
            setTimeout(() => this.successMessage.set(null), 5000);
        }
    }

    /**
     * Open view plan dialog
     */
    viewPlan(plan: OperationPlan): void {
        console.log('Viewing Plan Details:', plan);
        console.log('Operations:', plan.operations);

        this.selectedPlan.set(plan);
        this.viewDialogOpen.set(true);
    }

    /**
     * Close view plan dialog
     */
    onViewDialogClose(): void {
        this.viewDialogOpen.set(false);
        this.selectedPlan.set(null);
    }

    /**
     * Get status badge class
     */
    getStatusClass(status: PlanStatus): string {
        switch (status) {
            case 'TO_START_NO_DELAY':
                return 'bg-green-100 text-green-800';
            case 'TO_START_DELAYED':
                return 'bg-orange-100 text-orange-800';
            case 'STARTED':
                return 'bg-blue-100 text-blue-800';
            case 'COMPLETE':
                return 'bg-purple-100 text-purple-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    /**
     * Format date for display
     */
    formatDate(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-PT', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Format target date (date only)
     */
    formatTargetDate(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-PT', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }

    /**
     * Get algorithm display name
     */
    getAlgorithmLabel(algorithm: string): string {
        // Try to get translation, fall back to algorithm name
        const translationKey = 'algorithm_' + algorithm;
        const translated = this.t.translate(translationKey);
        // If translation returns the key itself, it means no translation found
        return translated !== translationKey ? translated : algorithm;
    }

    /**
     * Get dock ID from notification (US 4.1.3)
     */
    getDockId(plan: OperationPlan): string {
        // The dock is typically stored in the notification,
        // for now we use notificationId as reference or show placeholder
        return plan.notificationId?.substring(0, 10) || '-';
    }

    /**
     * Get first operation time (start or end) for display (US 4.1.3)
     */
    getFirstOperationTime(plan: OperationPlan, type: 'start' | 'end'): string {
        if (!plan.operations || plan.operations.length === 0) {
            return '-';
        }
        // Sort operations by sequence and get the first/last times
        const sorted = [...plan.operations].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

        if (type === 'start') {
            const firstOp = sorted[0];
            return firstOp.startTime ? new Date(firstOp.startTime).toLocaleString('pt-PT', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }) : '-';
        } else {
            const lastOp = sorted[sorted.length - 1];
            return lastOp.endTime ? new Date(lastOp.endTime).toLocaleString('pt-PT', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }) : '-';
        }
    }

    /**
     * Get assigned crane from first operation (US 4.1.3)
     */
    getAssignedCrane(plan: OperationPlan): string | null {
        if (!plan.operations || plan.operations.length === 0) {
            return null;
        }
        // Find first operation with assigned crane
        const opWithCrane = plan.operations.find(op => op.assignedCrane);
        return opWithCrane?.assignedCrane || null;
    }

    /**
     * Get count of assigned staff across all operations (US 4.1.3)
     */
    getAssignedStaffCount(plan: OperationPlan): number {
        if (!plan.operations || plan.operations.length === 0) {
            return 0;
        }
        // Collect unique staff across all operations
        const uniqueStaff = new Set<string>();
        plan.operations.forEach(op => {
            if (op.assignedStaff) {
                op.assignedStaff.forEach(staff => uniqueStaff.add(staff));
            }
        });
        return uniqueStaff.size;
    }

    /**
     * Get assigned staff IDs for tooltip hover (US 4.1.3)
     */
    getAssignedStaffTooltip(plan: OperationPlan): string {
        if (!plan.operations || plan.operations.length === 0) {
            return '';
        }
        const uniqueStaff = new Set<string>();
        plan.operations.forEach(op => {
            if (op.assignedStaff) {
                op.assignedStaff.forEach(staff => uniqueStaff.add(staff));
            }
        });
        return Array.from(uniqueStaff).join(', ');
    }

    /**
     * Extract error message from HTTP error
     */
    private getErrorMessage(err: unknown): string {
        const error = err as { error?: { message?: string }; message?: string };
        if (error.error?.message) {
            return error.error.message;
        }
        if (error.message) {
            return error.message;
        }
        return this.t.translate('error_loading_plans');
    }
}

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
    filterStartDate = signal('');
    filterEndDate = signal('');
    filterNotificationId = signal('');
    filterStatuses = signal<string[]>([]);
    sortBy = signal<'startTime' | 'createdAt' | 'sequenceNumber'>('createdAt');
    sortOrder = signal<'asc' | 'desc'>('desc');

    // Available status options (matches backend OperationStatus enum)
    statusOptions: OperationStatus[] = ['TO_START_NO_DELAY', 'TO_START_DELAYED', 'STARTED', 'COMPLETE'];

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
        this.filterNotificationId() !== '' ||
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

    /**
     * Load operation plans from backend with current filters
     * Uses searchPlans for User Story 4.1.3
     */
    loadPlans(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        // Build search params from current filter state
        const params: SearchPlansParams = {
            page: this.currentPage(),
            limit: this.pageSize(),
            sortBy: this.sortBy(),
            sortOrder: this.sortOrder()
        };

        // Add date filters if set
        if (this.filterStartDate()) {
            params.startDate = this.filterStartDate();
        }
        if (this.filterEndDate()) {
            params.endDate = this.filterEndDate();
        }

        // Add notification ID filter if set
        if (this.filterNotificationId()) {
            params.notificationId = this.filterNotificationId();
        }

        // Add status filter if set
        if (this.filterStatuses().length > 0) {
            params.statuses = this.filterStatuses().join(',');
        }

        this.planningService.searchPlans(params)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (response: PaginatedPlansResponse) => {
                    this.plans.set(response.data || []);
                    this.totalRecords.set(response.pagination?.total || 0);
                    this.totalPages.set(response.pagination?.totalPages || 0);
                },
                error: (err: unknown) => {
                    console.error('Error loading plans:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    this.plans.set([]);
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
     * Apply filters and search
     */
    applyFilters(): void {
        this.currentPage.set(1);
        this.loadPlans();
    }

    /**
     * Clear all filters
     */
    clearFilters(): void {
        this.filterStartDate.set('');
        this.filterEndDate.set('');
        this.filterNotificationId.set('');
        this.filterStatuses.set([]);
        this.currentPage.set(1);
        this.loadPlans();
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
    }

    /**
     * Toggle sort column
     */
    toggleSort(column: 'startTime' | 'createdAt' | 'sequenceNumber'): void {
        if (this.sortBy() === column) {
            // Toggle order
            this.sortOrder.set(this.sortOrder() === 'asc' ? 'desc' : 'asc');
        } else {
            // New column, default to ascending
            this.sortBy.set(column);
            this.sortOrder.set('asc');
        }
        this.loadPlans();
    }

    /**
     * Get sort icon for column
     */
    getSortIcon(column: 'startTime' | 'createdAt' | 'sequenceNumber'): string {
        if (this.sortBy() !== column) {
            return 'lucideArrowUpDown';
        }
        return this.sortOrder() === 'asc' ? 'lucideArrowUp' : 'lucideArrowDown';
    }

    /**
     * Go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
            this.loadPlans();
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
        this.loadPlans();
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

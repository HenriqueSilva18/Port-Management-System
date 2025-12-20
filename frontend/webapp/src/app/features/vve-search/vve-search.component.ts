import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { VveService } from '../../core/services/vve.service';
import {
    VesselVisitExecutionDto,
    VveFilters,
    ExecutionStatus
} from '../../api/models/vve.models';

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
    lucideFilter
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
            lucideFilter
        })
    ],
    templateUrl: './vve-search.component.html',
    styleUrls: ['./vve-search.component.scss']
})
export class VveSearchComponent implements OnInit {
    private vveService = inject(VveService);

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
}

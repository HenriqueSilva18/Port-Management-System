import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VveService } from '../../core/services/vve.service';
import {
    VesselVisitExecutionDto,
    VveFilters,
    ExecutionStatus
} from '../../api/models/vve.models';

/**
 * VVE Search Component
 * US 4.1.10 - Search and list Vessel Visit Executions
 */
@Component({
    selector: 'app-vve-search',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './vve-search.component.html',
    styleUrls: ['./vve-search.component.scss']
})
export class VveSearchComponent implements OnInit {
    // Filter form data
    filters: VveFilters = {};
    vesselIdInput: string = '';
    arrivalAfterInput: string = '';
    arrivalBeforeInput: string = '';
    statusInput: string = '';

    // Results
    executions: VesselVisitExecutionDto[] = [];
    loading = false;
    error: string | null = null;

    // Pagination
    currentPage = 1;
    pageSize = 10;
    totalPages = 0;
    totalRecords = 0;

    // UI state
    filterPanelCollapsed = false;

    // Enum for template
    ExecutionStatus = ExecutionStatus;

    constructor(private vveService: VveService) { }

    ngOnInit(): void {
        // Load initial data
        this.search();
    }

    /**
     * Perform search with current filters
     */
    search(): void {
        this.loading = true;
        this.error = null;

        // Build filters from form inputs
        this.filters = {};
        if (this.vesselIdInput.trim()) {
            this.filters.vesselId = this.vesselIdInput.trim();
        }
        if (this.arrivalAfterInput) {
            this.filters.arrivalAfter = new Date(this.arrivalAfterInput).toISOString();
        }
        if (this.arrivalBeforeInput) {
            this.filters.arrivalBefore = new Date(this.arrivalBeforeInput).toISOString();
        }
        if (this.statusInput) {
            this.filters.status = this.statusInput as ExecutionStatus;
        }

        this.vveService.searchVVEs(this.filters, this.currentPage, this.pageSize).subscribe({
            next: (response) => {
                this.executions = response.data;
                this.totalPages = response.pagination.totalPages;
                this.totalRecords = response.pagination.total;
                this.loading = false;
            },
            error: (err) => {
                console.error('Error searching VVEs:', err);
                this.error = 'Failed to load vessel visit executions. Please try again.';
                this.loading = false;
            }
        });
    }

    /**
     * Clear all filters and reset search
     */
    clearFilters(): void {
        this.vesselIdInput = '';
        this.arrivalAfterInput = '';
        this.arrivalBeforeInput = '';
        this.statusInput = '';
        this.currentPage = 1;
        this.search();
    }

    /**
     * Go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.search();
        }
    }

    /**
     * Toggle filter panel
     */
    toggleFilterPanel(): void {
        this.filterPanelCollapsed = !this.filterPanelCollapsed;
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
        return `${sign}${this.formatDuration(seconds)}`;
    }

    /**
     * Get status badge class
     */
    getStatusClass(status: ExecutionStatus): string {
        switch (status) {
            case ExecutionStatus.COMPLETED:
                return 'status-completed';
            case ExecutionStatus.IN_PROGRESS:
                return 'status-in-progress';
            case ExecutionStatus.CANCELLED:
                return 'status-cancelled';
            default:
                return '';
        }
    }
}

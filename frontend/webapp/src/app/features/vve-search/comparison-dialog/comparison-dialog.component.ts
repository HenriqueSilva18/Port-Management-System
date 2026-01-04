/**
 * Comparison Dialog Component
 * Displays comparison between planned and executed operations
 * Shows planned times, actual times, and delays for each operation
 */
import { Component, inject, signal, input, output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize, catchError } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { TRANSLATION_SERVICE_TOKEN } from '../../../application/ports/translation.service.interface';
import { PlanningService } from '../../../core/services/planning.service';
import {
    VesselVisitExecutionDto,
    ExecutedOperationDto
} from '../../../api/models/vve.models';
import { Operation, OperationPlan } from '../../../domain/models/operation-plan/operation-plan.model';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import {
    lucideX,
    lucideClock,
    lucideArrowUp,
    lucideArrowDown,
    lucideEqual,
    lucideChevronLeft,
    lucideChevronRight
} from '@ng-icons/lucide';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';

/**
 * Combined operation data for comparison display
 */
interface OperationComparison {
    operationId: string;
    containerIso: string;
    type: 'LOADING' | 'UNLOADING';
    plannedStart: string | null;
    plannedEnd: string | null;
    actualStart: string | null;
    actualEnd: string | null;
    startDelay: number | null;  // seconds
    endDelay: number | null;    // seconds
}

@Component({
    selector: 'app-comparison-dialog',
    standalone: true,
    imports: [
        CommonModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmIconImports,
        ...HlmPaginationImports
    ],
    providers: [
        provideIcons({
            lucideX,
            lucideClock,
            lucideArrowUp,
            lucideArrowDown,
            lucideEqual,
            lucideChevronLeft,
            lucideChevronRight
        })
    ],
    templateUrl: './comparison-dialog.component.html',
    styleUrls: ['./comparison-dialog.component.scss']
})
export class ComparisonDialogComponent implements OnInit {
    // Inputs
    vve = input.required<VesselVisitExecutionDto>();

    // Outputs
    closed = output<void>();

    // Services
    private planningService = inject(PlanningService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State
    loading = signal(true);
    error = signal<string | null>(null);
    operationComparisons = signal<OperationComparison[]>([]);
    totalStartDelay = signal<number>(0);
    totalEndDelay = signal<number>(0);

    // Pagination
    currentPage = signal(1);
    readonly pageSize = 5;

    /**
     * Get paginated operations for current page
     */
    get paginatedOperations(): OperationComparison[] {
        const all = this.operationComparisons();
        const start = (this.currentPage() - 1) * this.pageSize;
        return all.slice(start, start + this.pageSize);
    }

    /**
     * Total number of pages
     */
    get totalPages(): number {
        return Math.ceil(this.operationComparisons().length / this.pageSize);
    }

    /**
     * Go to specific page (0-indexed)
     */
    goToPage(page: number): void {
        if (page >= 0 && page < this.totalPages) {
            this.currentPage.set(page + 1);
        }
    }

    /**
     * Get array of page numbers (0-indexed, max 5 around current)
     */
    get pageNumbers(): number[] {
        const total = this.totalPages;
        const current = this.currentPage() - 1;
        const pages: number[] = [];
        let start = Math.max(0, current - 2);
        let end = Math.min(total, start + 5);
        if (end - start < 5) {
            start = Math.max(0, end - 5);
        }
        for (let i = start; i < end; i++) {
            pages.push(i);
        }
        return pages;
    }

    ngOnInit(): void {
        this.loadComparison();
    }

    /**
     * Load planned operations and match with executed operations
     */
    private loadComparison(): void {
        const vveData = this.vve();

        // Check if there's a way to find associated plan
        if (!vveData.operationPlanId && !vveData.notificationId) {
            this.error.set(this.t.translate('no_operation_plan') || 'This VVE does not have an associated operation plan.');
            this.loading.set(false);
            return;
        }

        // Fetch operation plan by notificationId
        this.planningService.getPlanByNotificationId(vveData.notificationId!)
            .pipe(
                catchError(err => {
                    console.error('Error loading operation plan:', err);
                    this.error.set(err.error?.message || 'Failed to load operation plan');
                    return of(null);
                }),
                finalize(() => this.loading.set(false))
            )
            .subscribe(plan => {
                if (plan) {
                    this.matchOperations(plan, vveData.executedOperations);
                }
            });
    }

    /**
     * Match planned operations with executed operations
     */
    private matchOperations(plan: OperationPlan, executedOps: ExecutedOperationDto[]): void {
        const comparisons: OperationComparison[] = [];
        let totalStartDelay = 0;
        let totalEndDelay = 0;

        // Track which executed operations have already been matched
        const usedExecutedOps = new Set<string>();

        // Go through all planned operations
        for (const plannedOp of plan.operations || []) {
            // Find matching executed operation by sequence number first (more reliable)
            let executedOp = executedOps.find(ex =>
                !usedExecutedOps.has(ex.operationId) &&
                ex.plannedOperationSequence === plannedOp.sequenceNumber
            );

            // Fallback: match by container ISO if sequence not found
            if (!executedOp) {
                executedOp = executedOps.find(ex =>
                    !usedExecutedOps.has(ex.operationId) &&
                    ex.cargoType === plannedOp.containerIso
                );
            }

            // Mark this executed operation as used
            if (executedOp) {
                usedExecutedOps.add(executedOp.operationId);
            }

            const comparison: OperationComparison = {
                operationId: `OP-${plannedOp.sequenceNumber}`,
                containerIso: plannedOp.containerIso,
                type: plannedOp.type as 'LOADING' | 'UNLOADING',
                plannedStart: plannedOp.startTime,
                plannedEnd: plannedOp.endTime,
                actualStart: executedOp?.actualStart || null,
                actualEnd: executedOp?.actualEnd || null,
                startDelay: null,
                endDelay: null
            };

            // Calculate delays if we have both planned and actual times
            if (plannedOp.startTime && executedOp?.actualStart) {
                comparison.startDelay = Math.floor(
                    (new Date(executedOp.actualStart).getTime() - new Date(plannedOp.startTime).getTime()) / 1000
                );
                totalStartDelay += comparison.startDelay;
            }

            if (plannedOp.endTime && executedOp?.actualEnd) {
                comparison.endDelay = Math.floor(
                    (new Date(executedOp.actualEnd).getTime() - new Date(plannedOp.endTime).getTime()) / 1000
                );
                totalEndDelay += comparison.endDelay;
            }

            comparisons.push(comparison);
        }

        this.operationComparisons.set(comparisons);
        this.totalStartDelay.set(totalStartDelay);
        this.totalEndDelay.set(totalEndDelay);
    }

    /**
     * Format datetime for display
     */
    formatDateTime(dateString: string | null): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Format duration in seconds to human-readable format with sign
     */
    formatDelay(seconds: number | null): string {
        if (seconds === null) return '-';

        const absSeconds = Math.abs(seconds);
        const hours = Math.floor(absSeconds / 3600);
        const minutes = Math.floor((absSeconds % 3600) / 60);

        let formatted = '';
        if (hours > 0) {
            formatted = `${hours}h ${minutes}m`;
        } else {
            formatted = `${minutes}m`;
        }

        if (seconds > 0) {
            return `+${formatted}`;
        } else if (seconds < 0) {
            return `-${formatted}`;
        }
        return formatted;
    }

    /**
     * Get CSS class for delay value
     */
    getDelayClass(seconds: number | null): string {
        if (seconds === null || seconds === 0) return 'text-gray-600';
        return seconds > 0 ? 'text-red-600' : 'text-green-600';
    }

    /**
     * Close the dialog
     */
    close(): void {
        this.closed.emit();
    }
}

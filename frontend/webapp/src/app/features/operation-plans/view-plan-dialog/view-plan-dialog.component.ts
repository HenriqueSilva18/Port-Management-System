/**
 * View Plan Dialog Component
 * Displays details of a saved operation plan
 * Updated for new Operation structure
 */
import { Component, inject, signal, computed, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { provideIcons } from '@ng-icons/core';
import { lucideShip, lucideCalendar, lucideChevronLeft, lucideChevronRight, lucideX, lucidePackage } from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { OperationPlan, Operation } from '@app/domain/models/operation-plan/operation-plan.model';

@Component({
    selector: 'app-view-plan-dialog',
    standalone: true,
    imports: [
        CommonModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmDialogImports,
        ...HlmPaginationImports,
        ...HlmIconImports,
        ...BrnDialogImports
    ],
    providers: [
        provideIcons({ lucideShip, lucideCalendar, lucideChevronLeft, lucideChevronRight, lucideX, lucidePackage })
    ],
    templateUrl: './view-plan-dialog.component.html',
    styles: [`
        :host {
            display: block;
        }
    `]
})
export class ViewPlanDialogComponent {
    // Output event for dialog close
    closed = output<void>();

    // Injections
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Dialog context and Input Plan
    context = input<any>(null);
    plan = input<OperationPlan | null>(null);

    // Pagination for operations
    operationsPage = signal(0);
    operationsPageSize = signal(5);

    // Computed: paginated operations
    paginatedOperations = computed(() => {
        const p = this.plan();
        if (!p || !p.operations) return [];
        const start = this.operationsPage() * this.operationsPageSize();
        const end = start + this.operationsPageSize();
        return p.operations.slice(start, end);
    });

    // Computed: total operation pages
    totalOperationPages = computed(() => {
        const p = this.plan();
        if (!p || !p.operations) return 0;
        return Math.ceil(p.operations.length / this.operationsPageSize());
    });

    // Computed: page numbers for operations (centered around current page)
    operationsPageNumbers = computed(() => {
        const total = this.totalOperationPages();
        const current = this.operationsPage();
        const pages: number[] = [];

        // Show up to 5 pages centered around current page
        let start = Math.max(0, current - 2);
        let end = Math.min(total, start + 5);

        // Adjust start if we're near the end
        if (end - start < 5) {
            start = Math.max(0, end - 5);
        }

        for (let i = start; i < end; i++) {
            pages.push(i);
        }
        return pages;
    });

    // Computed: operations by type
    loadingOperations = computed(() => {
        const p = this.plan();
        if (!p || !p.operations) return [];
        return p.operations.filter(op => op.type === 'LOADING');
    });

    unloadingOperations = computed(() => {
        const p = this.plan();
        if (!p || !p.operations) return [];
        return p.operations.filter(op => op.type === 'UNLOADING');
    });

    /**
     * Close dialog
     */
    onClose(): void {
        this.closed.emit();
        // Also try to close via context if available
        if (this.context() && this.context().close) {
            this.context().close();
        }
    }

    /**
     * Handle operations pagination
     */
    goToOperationsPage(page: number): void {
        this.operationsPage.set(page);
    }

    /**
     * Get status badge class
     */
    getStatusClass(status: string): string {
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
     * Get operation type badge class
     */
    getTypeClass(type: string): string {
        return type === 'LOADING'
            ? 'bg-green-100 text-green-800'
            : 'bg-orange-100 text-orange-800';
    }

    /**
     * Format datetime for display
     */
    formatDateTime(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-PT', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Format date for display
     */
    formatDate(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-PT', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
}

/**
 * View Plan Dialog Component
 * Displays details of a saved operation plan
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
import { lucideShip, lucideCalendar, lucideChevronLeft, lucideChevronRight, lucideX } from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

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
        provideIcons({ lucideShip, lucideCalendar, lucideChevronLeft, lucideChevronRight, lucideX })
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
    plan = input<any>(null); // Accepts the plan object

    // Pagination for operations
    operationsPage = signal(0);
    operationsPageSize = signal(5);

    // Computed: paginated operations
    paginatedOperations = computed(() => {
        const p = this.plan();
        if (!p || !p.plannedOperations) return [];
        const start = this.operationsPage() * this.operationsPageSize();
        const end = start + this.operationsPageSize();
        return p.plannedOperations.slice(start, end);
    });

    // Computed: total operation pages
    totalOperationPages = computed(() => {
        const p = this.plan();
        if (!p || !p.plannedOperations) return 0;
        return Math.ceil(p.plannedOperations.length / this.operationsPageSize());
    });

    // Computed: page numbers for operations
    operationsPageNumbers = computed(() => {
        const total = this.totalOperationPages();
        const pages: number[] = [];
        for (let i = 0; i < Math.min(total, 5); i++) {
            pages.push(i);
        }
        return pages;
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

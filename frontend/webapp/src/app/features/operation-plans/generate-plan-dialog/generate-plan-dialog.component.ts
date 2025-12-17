/**
 * Generate Plan Dialog Component
 * Multi-step dialog for generating and saving operation plans
 * User Story 4.1.2 - Using Spartan UI Components
 */
import { Component, OnInit, inject, signal, computed, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideSave, lucideLoader2, lucideCalendar, lucideShip, lucideAlertTriangle, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { PlanningService } from '@app/core/services/planning.service';
import {
    GeneratePlanRequest,
    GeneratedPlan,
    AlgorithmType,
    SavePlanResponse
} from '@app/domain/models/operation-plan/operation-plan.model';

type DialogStep = 'input' | 'preview' | 'saving';

@Component({
    selector: 'app-generate-plan-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmSelectImports,
        ...HlmDialogImports,
        ...HlmDatePickerImports,
        ...HlmPaginationImports,
        ...HlmIconImports,
        ...BrnSelectImports,
        ...BrnDialogImports
    ],
    providers: [
        provideIcons({ lucideArrowLeft, lucideSave, lucideLoader2, lucideCalendar, lucideShip, lucideAlertTriangle, lucideChevronLeft, lucideChevronRight })
    ],
    templateUrl: './generate-plan-dialog.component.html',
    styleUrls: ['./generate-plan-dialog.component.scss']
})
export class GeneratePlanDialogComponent implements OnInit {
    // Output event for dialog close
    closed = output<{ saved: boolean; planId?: string }>();

    // Injections
    private planningService = inject(PlanningService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Dialog context passed from parent
    dialogContext = input<{ close: (result: { saved: boolean; planId?: string }) => void } | null>(null);

    // State signals
    currentStep = signal<DialogStep>('input');
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    generatedPlan = signal<GeneratedPlan | null>(null);

    // Form values
    targetDate = signal<Date | null>(null);
    algorithmType = signal<AlgorithmType>('automatic');

    // Pagination for operations
    operationsPage = signal(0);
    operationsPageSize = signal(5);

    // Algorithm options
    algorithmOptions: { value: AlgorithmType; label: string }[] = [
        { value: 'automatic', label: 'algorithm_automatic' },
        { value: 'optimal', label: 'algorithm_optimal' },
        { value: 'heuristic', label: 'algorithm_heuristic' },
        { value: 'genetic', label: 'algorithm_genetic' }
    ];

    // Minimum date (null allows all dates)
    minDate: Date | null = null;

    // Computed: paginated operations
    paginatedOperations = computed(() => {
        const plan = this.generatedPlan();
        if (!plan) return [];
        const start = this.operationsPage() * this.operationsPageSize();
        const end = start + this.operationsPageSize();
        return plan.plannedOperations.slice(start, end);
    });

    // Computed: total operation pages
    totalOperationPages = computed(() => {
        const plan = this.generatedPlan();
        if (!plan) return 0;
        return Math.ceil(plan.plannedOperations.length / this.operationsPageSize());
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

    ngOnInit(): void {
        // Set default date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        this.targetDate.set(tomorrow);
    }

    /**
     * Handle date selection from date picker
     */
    onDateChange(date: Date | null): void {
        this.targetDate.set(date);
    }

    /**
     * Handle algorithm selection
     */
    onAlgorithmChange(value: string): void {
        this.algorithmType.set(value as AlgorithmType);
    }

    /**
     * Generate plan preview
     */
    onGeneratePreview(): void {
        const date = this.targetDate();
        if (!date) return;

        this.errorMessage.set(null);
        this.loading.set(true);

        const request: GeneratePlanRequest = {
            targetDate: this.formatDateForApi(date),
            algorithmType: this.algorithmType()
        };

        this.planningService.generatePlanPreview(request)
            .subscribe({
                next: (plan: GeneratedPlan) => {
                    this.generatedPlan.set(plan);
                    this.currentStep.set('preview');
                    this.loading.set(false);
                },
                error: (err: unknown) => {
                    console.error('Error generating plan:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    this.loading.set(false);
                }
            });
    }

    /**
     * Save the generated plan
     */
    onSavePlan(): void {
        const plan = this.generatedPlan();
        if (!plan) return;

        this.errorMessage.set(null);
        this.loading.set(true);
        this.currentStep.set('saving');

        this.planningService.savePlan({ plan })
            .subscribe({
                next: (response: SavePlanResponse) => {
                    this.loading.set(false);
                    if (response.success) {
                        // Close dialog and emit result
                        this.closed.emit({ saved: true, planId: response.savedPlanId });
                        const ctx = this.dialogContext();
                        if (ctx && ctx.close) {
                            ctx.close({ saved: true, planId: response.savedPlanId });
                        }
                    } else {
                        this.errorMessage.set(response.message || 'Failed to save plan');
                        this.currentStep.set('preview');
                    }
                },
                error: (err: unknown) => {
                    console.error('Error saving plan:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    this.currentStep.set('preview');
                    this.loading.set(false);
                }
            });
    }

    /**
     * Go back to input step
     */
    onBackToInput(): void {
        this.currentStep.set('input');
        this.generatedPlan.set(null);
        this.errorMessage.set(null);
    }

    /**
     * Close dialog without saving
     */
    onCancel(): void {
        this.closed.emit({ saved: false });
    }

    /**
     * Handle operations pagination
     */
    goToOperationsPage(page: number): void {
        this.operationsPage.set(page);
    }

    /**
     * Format date for API (YYYY-MM-DD)
     */
    private formatDateForApi(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * Format datetime for display
     */
    formatDateTime(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString('pt-PT', {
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

    /**
     * Get error message from error object
     */
    private getErrorMessage(err: unknown): string {
        const error = err as any;

        // Debugging: Try to extract as much info as possible
        if (error.error) {
            if (typeof error.error === 'string') return error.error;
            if (error.error.message) return error.error.message;
            return JSON.stringify(error.error);
        }

        if (error.message) {
            return error.message;
        }

        // Fallback for full object inspection
        try {
            return JSON.stringify(err);
        } catch (e) {
            return this.t.translate('error_generating_plan');
        }
    }
}

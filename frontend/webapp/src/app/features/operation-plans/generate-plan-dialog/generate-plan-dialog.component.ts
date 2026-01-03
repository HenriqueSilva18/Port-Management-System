/**
 * Generate Plan Dialog Component
 * Multi-step dialog for generating operation plans via IARTI
 * Updated to use IARTI integration for generating plans from notifications
 */
import { Component, OnInit, inject, signal, computed, output, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { provideIcons } from '@ng-icons/core';
import {
    lucideArrowLeft, lucideSave, lucideLoader2, lucideCalendar,
    lucideShip, lucideAlertTriangle, lucideChevronLeft, lucideChevronRight,
    lucideCheck, lucideX, lucidePackage
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { PlanningService, GenerateOperationPlansResponse } from '@app/core/services/planning.service';
import { OperationPlan, CreateOperationPlanRequest } from '@app/domain/models/operation-plan/operation-plan.model';

type DialogStep = 'input' | 'loading' | 'preview' | 'saving' | 'success';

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
        ...HlmPaginationImports,
        ...HlmIconImports,
        ...HlmDatePickerImports,
        ...BrnSelectImports,
        ...BrnDialogImports
    ],
    providers: [
        provideIcons({
            lucideArrowLeft, lucideSave, lucideLoader2, lucideCalendar,
            lucideShip, lucideAlertTriangle, lucideChevronLeft, lucideChevronRight,
            lucideCheck, lucideX, lucidePackage
        })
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
    successMessage = signal<string | null>(null);

    // Generated plans from IARTI
    generatedPlans = signal<OperationPlan[]>([]);
    selectedPlans = signal<Set<string>>(new Set());

    // Response metadata
    generationResponse = signal<GenerateOperationPlansResponse | null>(null);

    // Form values
    targetDate = signal<string>('');
    selectedDate = signal<Date | undefined>(undefined);

    // Saving progress
    savingProgress = signal(0);
    savedCount = signal(0);

    // Algorithm selection
    selectedAlgorithm = signal<string>('automatic');
    algorithmOptions = [
        { value: 'automatic', label: 'Automatic' },
        { value: 'optimal', label: 'Optimal' },
        { value: 'heuristic-dspt', label: 'Heuristic DSPT' },
        { value: 'genetic', label: 'Genetic' }
    ];

    // Pagination for plans list
    plansPage = signal(0);
    plansPageSize = signal(3);

    // Computed: paginated plans
    paginatedPlans = computed(() => {
        const plans = this.generatedPlans();
        const start = this.plansPage() * this.plansPageSize();
        const end = start + this.plansPageSize();
        return plans.slice(start, end);
    });

    // Computed: total plan pages
    totalPlanPages = computed(() => {
        const plans = this.generatedPlans();
        return Math.ceil(plans.length / this.plansPageSize());
    });

    // Computed: all selected?
    allSelected = computed(() => {
        const plans = this.generatedPlans();
        const selected = this.selectedPlans();
        return plans.length > 0 && plans.every(p => selected.has(p.notificationId));
    });

    // Computed: selected count
    selectedCount = computed(() => this.selectedPlans().size);

    ngOnInit(): void {
        // Set default date to today
        const today = new Date();
        this.targetDate.set(this.formatDateForInput(today));
        this.selectedDate.set(today);
    }

    /**
     * Handle date change from Spartan date-picker
     */
    onDateChange(date: Date): void {
        this.selectedDate.set(date);
        this.targetDate.set(this.formatDateForInput(date));
    }

    /**
     * Generate plans via IARTI
     */
    onGeneratePlans(): void {
        const date = this.targetDate();
        if (!date) return;

        this.errorMessage.set(null);
        this.currentStep.set('loading');
        this.loading.set(true);

        this.planningService.generateOperationPlansForDate(date, this.selectedAlgorithm())
            .subscribe({
                next: (response: GenerateOperationPlansResponse) => {
                    this.generationResponse.set(response);
                    this.generatedPlans.set(response.plans);

                    // Select all by default
                    const allIds = new Set(response.plans.map(p => p.notificationId));
                    this.selectedPlans.set(allIds);

                    this.currentStep.set('preview');
                    this.loading.set(false);
                },
                error: (err: unknown) => {
                    console.error('Error generating plans:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    this.currentStep.set('input');
                    this.loading.set(false);
                }
            });
    }

    /**
     * Toggle plan selection
     */
    togglePlanSelection(notificationId: string): void {
        const selected = new Set(this.selectedPlans());
        if (selected.has(notificationId)) {
            selected.delete(notificationId);
        } else {
            selected.add(notificationId);
        }
        this.selectedPlans.set(selected);
    }

    /**
     * Toggle all selection
     */
    toggleAllSelection(): void {
        if (this.allSelected()) {
            this.selectedPlans.set(new Set());
        } else {
            const allIds = new Set(this.generatedPlans().map(p => p.notificationId));
            this.selectedPlans.set(allIds);
        }
    }

    /**
     * Save selected plans - SEQUENTIALLY to avoid server overload
     */
    onSaveSelectedPlans(): void {
        const selected = this.selectedPlans();
        const plansToSave = this.generatedPlans().filter(p => selected.has(p.notificationId));

        if (plansToSave.length === 0) {
            this.errorMessage.set('Please select at least one plan to save');
            return;
        }

        this.errorMessage.set(null);
        this.currentStep.set('saving');
        this.loading.set(true);
        this.savedCount.set(0);

        // Save plans sequentially to avoid overwhelming the server
        this.saveNextPlan(plansToSave, 0);
    }

    /**
     * Save plans one at a time recursively
     */
    private saveNextPlan(plans: OperationPlan[], index: number): void {
        if (index >= plans.length) {
            // All done!
            this.successMessage.set(`Successfully saved ${plans.length} operation plan(s)`);
            this.currentStep.set('success');
            this.loading.set(false);
            return;
        }

        const plan = plans[index];
        const request: CreateOperationPlanRequest = {
            notificationId: plan.notificationId,
            operations: plan.operations,
            delay: plan.delay,  // Include delay from IARTI
            metadata: {
                author: plan.metadata.author,
                authorId: plan.metadata.authorId,
                authorEmail: plan.metadata.authorEmail,
                algorithmUsed: plan.metadata.algorithmUsed
            }
        };

        this.planningService.createPlan(request).subscribe({
            next: () => {
                this.savedCount.set(index + 1);
                // Save next plan
                this.saveNextPlan(plans, index + 1);
            },
            error: (err: unknown) => {
                console.error(`Error saving plan ${index + 1}:`, err);
                this.errorMessage.set(`Error saving plan ${plan.notificationId}: ${this.getErrorMessage(err)}`);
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
        this.generatedPlans.set([]);
        this.selectedPlans.set(new Set());
        this.errorMessage.set(null);
    }

    /**
     * Close dialog
     */
    onClose(saved: boolean = false): void {
        this.closed.emit({ saved });
        const ctx = this.dialogContext();
        if (ctx && ctx.close) {
            ctx.close({ saved });
        }
    }

    /**
     * Handle plans pagination
     */
    goToPlansPage(page: number): void {
        this.plansPage.set(page);
    }

    /**
     * Format date for input (YYYY-MM-DD)
     */
    private formatDateForInput(date: Date): string {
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
     * Get error message from error object
     */
    private getErrorMessage(err: unknown): string {
        const error = err as any;

        if (error.error) {
            if (typeof error.error === 'string') return error.error;
            if (error.error.message) return error.error.message;
            return JSON.stringify(error.error);
        }

        if (error.message) {
            return error.message;
        }

        try {
            return JSON.stringify(err);
        } catch (e) {
            return this.t.translate('error_generating_plan');
        }
    }
}

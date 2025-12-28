/**
 * Edit Plan Dialog Component (US 4.1.4)
 * Dialog for manually updating operation plan with resource assignments
 */
import { Component, inject, signal, computed, output, input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { provideIcons } from '@ng-icons/core';
import { lucideX, lucideSave, lucideAlertTriangle, lucideEdit, lucideClock, lucideUser, lucideTruck, lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { OperationPlan, Operation, UpdatePlanRequest, ResourceWarning } from '@app/domain/models/operation-plan/operation-plan.model';
import { PlanningService } from '@app/core/services/planning.service';
import { ResourcesService } from '@app/core/services/resources.service';
import { StaffService } from '@app/core/services/staff.service';
import { AuthService } from '@app/core/auth.service';
import { finalize, forkJoin } from 'rxjs';

@Component({
    selector: 'app-edit-plan-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmDialogImports,
        ...HlmIconImports,
        ...HlmSelectImports,
        ...HlmPaginationImports,
        ...BrnSelectImports,
        ...BrnDialogImports
    ],
    providers: [
        provideIcons({ lucideX, lucideSave, lucideAlertTriangle, lucideEdit, lucideClock, lucideUser, lucideTruck, lucideChevronLeft, lucideChevronRight })
    ],
    templateUrl: './edit-plan-dialog.component.html',
    styles: [`
        :host { display: block; }
    `]
})
export class EditPlanDialogComponent implements OnInit {
    // Output event for dialog close
    closed = output<{ saved: boolean; planId?: string } | undefined>();

    // Injections
    t = inject(TRANSLATION_SERVICE_TOKEN);
    private planningService = inject(PlanningService);
    private resourcesService = inject(ResourcesService);
    private staffService = inject(StaffService);
    private authService = inject(AuthService);

    // Dialog context and Input Plan
    context = input<any>(null);
    plan = input<OperationPlan | null>(null);

    // State
    loading = signal(false);
    saving = signal(false);
    errorMessage = signal<string | null>(null);

    // Resource data
    cranes = signal<any[]>([]);
    staffMembers = signal<any[]>([]);

    // Editable operations
    editableOperations = signal<Operation[]>([]);

    // Form fields
    reasonForChange = signal('');

    // Warnings from backend
    warnings = signal<ResourceWarning[]>([]);
    showWarningsAlert = signal(false);

    // Validation errors
    validationErrors = signal<string[]>([]);

    // Pagination for operations
    operationsPage = signal(0);
    operationsPageSize = signal(5);

    // Computed: paginated operations for display
    paginatedOperations = computed(() => {
        const ops = this.editableOperations();
        const start = this.operationsPage() * this.operationsPageSize();
        const end = start + this.operationsPageSize();
        return ops.slice(start, end);
    });

    // Computed: total operation pages
    totalOperationPages = computed(() => {
        const ops = this.editableOperations();
        return Math.ceil(ops.length / this.operationsPageSize());
    });

    // Computed: page numbers for operations
    operationsPageNumbers = computed(() => {
        const total = this.totalOperationPages();
        const current = this.operationsPage();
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
    });

    ngOnInit(): void {
        this.loadResources();
        this.initializeOperations();
    }

    /**
     * Initialize editable operations from plan
     */
    private initializeOperations(): void {
        const p = this.plan();
        if (p && p.operations) {
            // Deep copy operations for editing
            this.editableOperations.set(p.operations.map(op => ({ ...op })));
        }
    }

    /**
     * Load cranes and staff from backend
     */
    private loadResources(): void {
        this.loading.set(true);

        forkJoin({
            resources: this.resourcesService.searchPhysicalResources(),  // Fetch all resources
            staff: this.staffService.getStaffMembers()
        }).pipe(
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: ({ resources, staff }) => {
                console.log('[EditPlanDialog] All resources loaded:', resources);
                console.log('[EditPlanDialog] Staff loaded:', staff);

                // Show all physical resources as potential cranes
                // The API may not have proper type filtering
                const allResources = resources || [];
                console.log('[EditPlanDialog] Resource types found:',
                    [...new Set(allResources.map((r: any) => r.type))]
                );

                // Use all resources since type filtering may not work
                this.cranes.set(allResources);
                this.staffMembers.set(staff || []);

                console.log('[EditPlanDialog] Cranes available:', this.cranes().length);
                console.log('[EditPlanDialog] Staff available:', this.staffMembers().length);
            },
            error: (err) => {
                console.error('[EditPlanDialog] Error loading resources:', err);
                // Continue without resources - dropdowns will be empty
            }
        });
    }

    /**
     * Update operation crane assignment
     */
    updateCrane(index: number, craneCode: string): void {
        const ops = [...this.editableOperations()];
        ops[index] = { ...ops[index], assignedCrane: craneCode };
        this.editableOperations.set(ops);
    }

    /**
     * Update operation start time
     */
    updateStartTime(index: number, time: string): void {
        const ops = [...this.editableOperations()];
        ops[index] = { ...ops[index], startTime: time };
        this.editableOperations.set(ops);
    }

    /**
     * Update operation end time
     */
    updateEndTime(index: number, time: string): void {
        const ops = [...this.editableOperations()];
        ops[index] = { ...ops[index], endTime: time };
        this.editableOperations.set(ops);
    }

    /**
     * Update operation staff assignment (receives full array from multi-select)
     */
    updateStaff(index: number, staffIds: string[]): void {
        const ops = [...this.editableOperations()];
        ops[index] = { ...ops[index], assignedStaff: staffIds || [] };
        this.editableOperations.set(ops);
    }

    /**
     * Client-side validation
     */
    private validate(): boolean {
        const errors: string[] = [];

        // Check reason for change
        if (!this.reasonForChange().trim()) {
            errors.push(this.t.translate('reason_required'));
        }

        // Check time ranges
        for (const op of this.editableOperations()) {
            const start = new Date(op.startTime);
            const end = new Date(op.endTime);
            if (start >= end) {
                errors.push(`${this.t.translate('operation')} ${op.sequenceNumber}: ${this.t.translate('end_time_after_start')}`);
            }
        }

        this.validationErrors.set(errors);
        return errors.length === 0;
    }

    /**
     * Save changes
     */
    onSave(): void {
        if (!this.validate()) {
            return;
        }

        const p = this.plan();
        if (!p) return;

        this.saving.set(true);
        this.errorMessage.set(null);

        const request: UpdatePlanRequest = {
            operations: this.editableOperations(),
            reasonForChange: this.reasonForChange(),
            authorId: this.authService.userId() || 'unknown',
            authorEmail: this.authService.userEmail() || 'unknown@system'
        };

        this.planningService.updatePlan(p.id, request)
            .pipe(finalize(() => this.saving.set(false)))
            .subscribe({
                next: (response) => {
                    if (response.warnings && response.warnings.length > 0) {
                        this.warnings.set(response.warnings);
                        this.showWarningsAlert.set(true);
                    } else {
                        this.closed.emit({ saved: true, planId: p.id });
                        this.context()?.close();
                    }
                },
                error: (err) => {
                    console.error('Error updating plan:', err);
                    this.errorMessage.set(err.error?.message || this.t.translate('error_updating_plan'));
                }
            });
    }

    /**
     * Confirm save despite warnings
     */
    confirmSaveWithWarnings(): void {
        const p = this.plan();
        this.showWarningsAlert.set(false);
        this.closed.emit({ saved: true, planId: p?.id });
        this.context()?.close();
    }

    /**
     * Cancel save due to warnings
     */
    cancelSaveWithWarnings(): void {
        this.showWarningsAlert.set(false);
    }

    /**
     * Close dialog without saving
     */
    onClose(): void {
        this.closed.emit(undefined);
        this.context()?.close();
    }

    /**
     * Format datetime for input
     */
    formatDateTimeForInput(dateString: string): string {
        if (!dateString) return '';
        return dateString.substring(0, 16); // YYYY-MM-DDTHH:mm
    }

    /**
     * Get warning code display class
     */
    getWarningClass(code: string): string {
        if (code.includes('UNAVAILABLE')) return 'text-red-600';
        if (code.includes('CONFLICT')) return 'text-orange-600';
        return 'text-yellow-600';
    }

    /**
     * Navigate to operations page
     */
    goToOperationsPage(page: number): void {
        this.operationsPage.set(page);
    }

    /**
     * Get actual index in editableOperations from paginated index
     */
    getActualIndex(paginatedIndex: number): number {
        return this.operationsPage() * this.operationsPageSize() + paginatedIndex;
    }
}

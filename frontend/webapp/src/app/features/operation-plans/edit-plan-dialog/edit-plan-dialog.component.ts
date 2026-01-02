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

// Extended interface for UI-specific properties
interface EditableOperation extends Operation {
    isLocked: boolean;
}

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
        
        /* Style the dropdown menu container with a border */
        :host ::ng-deep hlm-select-content {
            border: 1px solid #e5e7eb !important;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
        }
        
        /* Style the selected/highlighted option with dark green */
        :host ::ng-deep hlm-option[data-highlighted],
        :host ::ng-deep hlm-option:hover {
            background-color: rgba(18, 51, 50, 0.1) !important;
        }
        
        :host ::ng-deep hlm-option[data-state="checked"] {
            background-color: rgba(18, 51, 50, 0.15) !important;
        }
        
        :host ::ng-deep hlm-option[data-state="checked"]::before,
        :host ::ng-deep hlm-option[data-highlighted]::before {
            color: #123332 !important;
        }
        
        /* Style datetime-local picker focus ring to use dark green */
        :host input[type="datetime-local"]:focus {
            border-color: #123332 !important;
            box-shadow: 0 0 0 1px #123332 !important;
        }
        
        :host input[type="datetime-local"]:hover {
            border-color: rgba(18, 51, 50, 0.5) !important;
        }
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

    // Operation status options for dropdown
    operationStatusOptions = [
        { value: 'TO_START_NO_DELAY', label: 'status_TO_START_NO_DELAY' },
        { value: 'TO_START_DELAYED', label: 'status_TO_START_DELAYED' },
        { value: 'STARTED', label: 'status_STARTED' },
        { value: 'COMPLETE', label: 'status_COMPLETE' }
    ];

    // Plan status options for dropdown (same values for the main plan)
    planStatusOptions = [
        { value: 'TO_START_NO_DELAY', label: 'status_TO_START_NO_DELAY' },
        { value: 'TO_START_DELAYED', label: 'status_TO_START_DELAYED' },
        { value: 'STARTED', label: 'status_STARTED' },
        { value: 'COMPLETE', label: 'status_COMPLETE' }
    ];

    // Editable plan status
    editablePlanStatus = signal<string>('TO_START_NO_DELAY');

    // Editable operations
    editableOperations = signal<EditableOperation[]>([]);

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
     * Initialize editable operations and plan status from plan
     */
    private initializeOperations(): void {
        const p = this.plan();
        if (p) {
            // Initialize plan status
            if (p.status) {
                this.editablePlanStatus.set(p.status);
            }
            // Deep copy operations for editing
            if (p.operations) {
                this.editableOperations.set(p.operations.map(op => ({
                    ...op,
                    isLocked: op.status === 'COMPLETE' // Lock if operation is already complete
                })));
            }
        }
    }

    /**
     * Load cranes and staff from backend
     * Cranes are filtered by the dock assigned to this vessel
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
                const p = this.plan();
                const assignedDock = p?.vesselInfo?.assignedDock;

                console.log('[EditPlanDialog] All resources loaded:', resources);
                console.log('[EditPlanDialog] Staff loaded:', staff);
                console.log('[EditPlanDialog] Plan assigned dock:', assignedDock);

                const allResources = resources || [];

                // Filter cranes by the dock assigned to this vessel
                // Only show cranes that are assigned to the same dock
                let filteredCranes = allResources;
                if (assignedDock) {
                    filteredCranes = allResources.filter((r: any) =>
                        r.assignedArea === assignedDock
                    );
                    console.log('[EditPlanDialog] Cranes filtered by dock:', assignedDock, filteredCranes.length);
                } else {
                    console.log('[EditPlanDialog] No dock assigned, showing all resources');
                }

                this.cranes.set(filteredCranes);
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
     * Update operation status
     */
    updateOperationStatus(index: number, status: string): void {
        const ops = [...this.editableOperations()];
        ops[index] = { ...ops[index], status: status as any };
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
     * Step 1: Validate changes (no save yet)
     * If conflicts exist, show dialog for user confirmation
     * If no conflicts, save immediately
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
            status: this.editablePlanStatus(),
            reasonForChange: this.reasonForChange(),
            authorId: this.authService.userId() || 'unknown',
            authorEmail: this.authService.userEmail() || 'unknown@system'
        };

        // Step 1: Validate first (no save)
        this.planningService.validatePlanChanges(p.id, request)
            .pipe(finalize(() => this.saving.set(false)))
            .subscribe({
                next: (response) => {
                    if (response.warnings && response.warnings.length > 0) {
                        // Show conflicts - let user decide whether to save
                        this.warnings.set(response.warnings);
                        this.showWarningsAlert.set(true);
                    } else {
                        // No conflicts - save immediately
                        this.performSave();
                    }
                },
                error: (err) => {
                    console.error('Error validating plan:', err);
                    this.errorMessage.set(err.error?.message || this.t.translate('error_validating_plan'));
                }
            });
    }

    /**
     * Step 2: Actually save the changes (called after validation passes or user confirms)
     */
    private performSave(): void {
        const p = this.plan();
        if (!p) return;

        this.saving.set(true);
        this.errorMessage.set(null);

        const request: UpdatePlanRequest = {
            operations: this.editableOperations(),
            status: this.editablePlanStatus(),
            reasonForChange: this.reasonForChange(),
            authorId: this.authService.userId() || 'unknown',
            authorEmail: this.authService.userEmail() || 'unknown@system'
        };

        this.planningService.updatePlan(p.id, request)
            .pipe(finalize(() => this.saving.set(false)))
            .subscribe({
                next: () => {
                    this.closed.emit({ saved: true, planId: p.id });
                    this.context()?.close();
                },
                error: (err) => {
                    console.error('Error updating plan:', err);
                    this.errorMessage.set(err.error?.message || this.t.translate('error_updating_plan'));
                }
            });
    }

    /**
     * User confirmed to save despite warnings
     */
    confirmSaveWithWarnings(): void {
        this.showWarningsAlert.set(false);
        this.performSave();
    }

    /**
     * User cancelled - go back to editing (no save happens)
     */
    cancelSaveWithWarnings(): void {
        this.showWarningsAlert.set(false);
        // Do nothing - changes are NOT saved, user can continue editing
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
     * Get translated warning message based on warning code and data
     */
    getTranslatedWarningMessage(warning: ResourceWarning): string {
        const resourceId = warning.resourceId || '';

        // Parse overlap count from the original message if present
        const overlapMatch = warning.message?.match(/has (\d+) overlapping/);
        const overlapCount = overlapMatch ? overlapMatch[1] : '1';

        if (warning.code === 'CRANE_CONFLICT') {
            // Translate: "Crane '{resourceId}' has {count} overlapping operation(s) scheduled"
            return this.t.translate('conflict_crane_overlapping')
                .replace('{resourceId}', resourceId)
                .replace('{count}', overlapCount);
        } else if (warning.code === 'STAFF_CONFLICT') {
            // Translate: "Staff '{resourceId}' has {count} overlapping operation(s) scheduled"
            return this.t.translate('conflict_staff_overlapping')
                .replace('{resourceId}', resourceId)
                .replace('{count}', overlapCount);
        } else if (warning.code === 'CRANE_UNAVAILABLE') {
            return this.t.translate('crane_unavailable_message') || warning.message;
        } else if (warning.code === 'STAFF_UNAVAILABLE') {
            return this.t.translate('staff_unavailable_message') || warning.message;
        }

        // Fallback to original message
        return warning.message;
    }

    /**
     * Format datetime for short display in warnings (DD/MM HH:mm)
     */
    formatDateTimeShort(dateString: string): string {
        if (!dateString) return '-';
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${day}/${month} ${hours}:${minutes}`;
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

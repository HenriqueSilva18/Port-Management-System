/**
 * Update Operations Dialog Component (US 4.1.9)
 * Dialog for updating VVE executed operations with start/end times and resources
 * Loads planned operations from Operation Plan to use as templates
 */
import { Component, inject, signal, input, output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { VveService } from '../../../core/services/vve.service';
import { AuthService } from '../../../core/auth.service';
import { PlanningService } from '../../../core/services/planning.service';
import { TRANSLATION_SERVICE_TOKEN } from '../../../application/ports/translation.service.interface';
import {
    VesselVisitExecutionDto,
    ExecutedOperationDto,
    ExecutedOperationStatus,
    UpdateExecutedOperationsRequest
} from '../../../api/models/vve.models';
import { Operation, OperationPlan } from '../../../domain/models/operation-plan/operation-plan.model';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
    lucideX,
    lucideSave,
    lucidePlus,
    lucideTrash2,
    lucidePlay,
    lucideCheck,
    lucideCheckCircle,
    lucideClock,
    lucideDownload,
    lucideChevronLeft,
    lucideChevronRight
} from '@ng-icons/lucide';

interface EditableOperation {
    index: number;
    operationId: string;
    cargoType: string;
    operationType?: 'LOADING' | 'UNLOADING'; // NEW: Operation type
    quantity: number;
    actualDuration: number;
    resourcesUsed: string[];
    actualStart: string;
    actualEnd: string;
    status?: ExecutedOperationStatus;
    plannedOperationSequence?: number;
    isLocked: boolean; // Lock completed operations
    [key: string]: string | number | boolean | string[] | ExecutedOperationStatus | 'LOADING' | 'UNLOADING' | undefined;
}

@Component({
    selector: 'app-update-operations-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmIconImports,
        ...HlmSelectImports,
        ...HlmPaginationImports,
        ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucideX,
            lucideSave,
            lucidePlus,
            lucideTrash2,
            lucidePlay,
            lucideCheck,
            lucideCheckCircle,
            lucideClock,
            lucideDownload,
            lucideChevronLeft,
            lucideChevronRight
        })
    ],
    templateUrl: './update-operations-dialog.component.html',
    styleUrls: ['./update-operations-dialog.component.scss']
})
export class UpdateOperationsDialogComponent implements OnInit {
    // Inputs
    vve = input.required<VesselVisitExecutionDto>();

    // Outputs
    closed = output<{ updated: boolean }>();

    // Services
    private vveService = inject(VveService);
    private authService = inject(AuthService);
    private planningService = inject(PlanningService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State
    operations = signal<EditableOperation[]>([]);
    loading = signal(false);
    error = signal<string | null>(null);
    success = signal<string | null>(null);

    // Planned operations from Operation Plan
    plannedOperations = signal<Operation[]>([]);
    operationPlan = signal<OperationPlan | null>(null);
    loadingPlan = signal(false);

    // Pagination for planned operations
    plannedOpsPage = signal(1);
    plannedOpsPageSize = 5;

    // Pagination for executed operations
    executedOpsPage = signal(1);
    executedOpsPageSize = 5;

    // Status options (matching backend validation: STARTED, COMPLETED, DELAYED)
    statusOptions: { value: ExecutedOperationStatus; label: string }[] = [
        { value: 'STARTED', label: 'Started' },
        { value: 'COMPLETED', label: 'Completed' },
        { value: 'DELAYED', label: 'Delayed' }
    ];

    ngOnInit(): void {
        this.initializeOperations();
        this.loadPlannedOperations();
    }

    /**
     * Initialize operations from VVE data
     */
    private initializeOperations(): void {
        const vveData = this.vve();
        if (vveData.executedOperations && vveData.executedOperations.length > 0) {
            this.operations.set(
                vveData.executedOperations.map((op: ExecutedOperationDto, index: number) => ({
                    index,
                    operationId: op.operationId,
                    cargoType: op.cargoType,
                    quantity: op.quantity,
                    actualDuration: op.actualDuration,
                    resourcesUsed: [...op.resourcesUsed],
                    actualStart: op.actualStart,
                    actualEnd: op.actualEnd,
                    status: op.status || 'STARTED',
                    plannedOperationSequence: op.plannedOperationSequence,
                    operationType: op.operationType,
                    isLocked: op.status === 'COMPLETED' // Lock if already completed
                }))
            );
        } else {
            this.operations.set([]);
        }
    }

    /**
     * Load planned operations from the Operation Plan associated with the VVE's notification
     */
    private loadPlannedOperations(): void {
        const vveData = this.vve();
        if (!vveData.notificationId) {
            console.log('No notification ID on VVE, cannot load planned operations');
            return;
        }

        this.loadingPlan.set(true);
        this.planningService.getPlanByNotificationId(vveData.notificationId)
            .pipe(
                catchError(err => {
                    console.error('Error loading operation plan:', err);
                    return of(null);
                }),
                finalize(() => this.loadingPlan.set(false))
            )
            .subscribe(plan => {
                if (plan) {
                    this.operationPlan.set(plan);
                    this.plannedOperations.set(plan.operations || []);
                }
            });
    }

    /**
     * Get planned operations that haven't been added yet (by container ISO)
     */
    get availablePlannedOps(): Operation[] {
        const addedContainers = new Set(
            this.operations().map(op => op.cargoType)
        );
        return this.plannedOperations().filter(op => !addedContainers.has(op.containerIso));
    }

    /**
     * Get paginated planned operations (only those not yet added)
     */
    get paginatedPlannedOps(): Operation[] {
        const available = this.availablePlannedOps;
        const start = (this.plannedOpsPage() - 1) * this.plannedOpsPageSize;
        return available.slice(start, start + this.plannedOpsPageSize);
    }

    /**
     * Total pages for available planned operations
     */
    get plannedOpsTotalPages(): number {
        return Math.ceil(this.availablePlannedOps.length / this.plannedOpsPageSize);
    }

    /**
     * Go to previous page of planned operations
     */
    prevPlannedOpsPage(): void {
        if (this.plannedOpsPage() > 1) {
            this.plannedOpsPage.update(p => p - 1);
        }
    }

    /**
     * Go to next page of planned operations
     */
    nextPlannedOpsPage(): void {
        if (this.plannedOpsPage() < this.plannedOpsTotalPages) {
            this.plannedOpsPage.update(p => p + 1);
        }
    }

    /**
     * Go to specific planned operations page (0-indexed)
     */
    goToPlannedOpsPage(page: number): void {
        if (page >= 0 && page < this.plannedOpsTotalPages) {
            this.plannedOpsPage.set(page + 1);
        }
    }

    /**
     * Get array of page numbers for planned operations (0-indexed, max 5 around current)
     */
    get plannedOpsPageNumbers(): number[] {
        const total = this.plannedOpsTotalPages;
        const current = this.plannedOpsPage() - 1; // Convert to 0-indexed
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

    /**
     * Get paginated executed operations
     */
    get paginatedExecutedOps(): EditableOperation[] {
        const all = this.operations();
        const start = (this.executedOpsPage() - 1) * this.executedOpsPageSize;
        return all.slice(start, start + this.executedOpsPageSize);
    }

    /**
     * Total pages for executed operations
     */
    get executedOpsTotalPages(): number {
        return Math.ceil(this.operations().length / this.executedOpsPageSize);
    }

    /**
     * Go to specific executed operations page (0-indexed)
     */
    goToExecutedOpsPage(page: number): void {
        if (page >= 0 && page < this.executedOpsTotalPages) {
            this.executedOpsPage.set(page + 1);
        }
    }

    /**
     * Get array of page numbers for executed operations (0-indexed, max 5 around current)
     */
    get executedOpsPageNumbers(): number[] {
        const total = this.executedOpsTotalPages;
        const current = this.executedOpsPage() - 1; // Convert to 0-indexed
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

    /**
     * Load a planned operation as an executed operation template
     */
    loadFromPlan(plannedOp: Operation): void {
        const now = new Date();
        const start = new Date(plannedOp.startTime);
        const end = new Date(plannedOp.endTime);
        const durationSeconds = Math.floor((end.getTime() - start.getTime()) / 1000);

        // Collect resources
        const resources: string[] = [];
        if (plannedOp.assignedCrane) {
            resources.push(plannedOp.assignedCrane);
        }
        if (plannedOp.assignedStaff) {
            resources.push(...plannedOp.assignedStaff);
        }

        const newOp: EditableOperation = {
            index: this.operations().length,
            operationId: `OP-${plannedOp.sequenceNumber}`,
            cargoType: plannedOp.containerIso,
            operationType: plannedOp.type as 'LOADING' | 'UNLOADING',
            quantity: 1,
            actualDuration: durationSeconds > 0 ? durationSeconds : 3600,
            resourcesUsed: resources,
            actualStart: plannedOp.startTime,
            actualEnd: plannedOp.endTime,
            status: 'STARTED',
            plannedOperationSequence: plannedOp.sequenceNumber,
            isLocked: false
        };

        this.operations.update(ops => [...ops, newOp]);
    }

    /**
     * Load all available planned operations as executed operations
     */
    loadAllFromPlan(): void {
        const available = this.availablePlannedOps;
        available.forEach(op => this.loadFromPlan(op));
    }



    /**
     * Add a new empty operation
     */
    addOperation(): void {
        const now = new Date();
        const later = new Date(now.getTime() + 3600000);
        const newOp: EditableOperation = {
            index: this.operations().length,
            operationId: `OP-${Date.now()}`,
            cargoType: '',
            quantity: 1,
            actualDuration: 3600,
            resourcesUsed: [],
            actualStart: now.toISOString(),
            actualEnd: later.toISOString(),
            status: 'STARTED',
            isLocked: false
        };
        this.operations.update(ops => [...ops, newOp]);
    }

    /**
     * Remove an operation by index
     */
    removeOperation(index: number): void {
        this.operations.update(ops => ops.filter((_, i) => i !== index));
    }

    /**
     * Set all unlocked operations to COMPLETED
     */
    setAllCompleted(): void {
        this.operations.update(ops =>
            ops.map(op => {
                // detailed check: if unlocked, set to COMPLETED. If already locked, keep as is.
                if (!op.isLocked) {
                    return { ...op, status: 'COMPLETED' };
                }
                return op;
            })
        );
    }

    /**
     * Update operation field
     */
    updateOperation(operationId: string, field: keyof EditableOperation, value: string | number | string[]): void {
        this.operations.update(ops => {
            return ops.map(op => {
                if (op.operationId === operationId) {
                    const updated = { ...op, [field]: value };

                    // Auto-calculate duration if start/end times change
                    if (field === 'actualStart' || field === 'actualEnd') {
                        const start = new Date(updated.actualStart).getTime();
                        const end = new Date(updated.actualEnd).getTime();
                        if (end > start) {
                            updated.actualDuration = Math.floor((end - start) / 1000);
                        }
                    }
                    return updated;
                }
                return op;
            });
        });
    }

    /**
     * Format datetime for input fields
     */
    formatDateTimeForInput(dateString: string): string {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16);
    }

    /**
     * Format duration in seconds to human-readable
     */
    formatDuration(seconds: number): string {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }

    /**
     * Get status badge class
     */
    getStatusClass(status?: ExecutedOperationStatus): string {
        switch (status) {
            case 'COMPLETED':
                return 'bg-green-100 text-green-800';
            case 'STARTED':
                return 'bg-blue-100 text-blue-800';
            case 'DELAYED':
                return 'bg-yellow-100 text-yellow-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    /**
     * Validate operations before save
     */
    private validate(): boolean {
        const ops = this.operations();

        for (let i = 0; i < ops.length; i++) {
            const op = ops[i];
            if (!op.cargoType?.trim()) {
                this.error.set(`Operation ${i + 1}: Cargo type is required`);
                return false;
            }
            if (op.quantity <= 0) {
                this.error.set(`Operation ${i + 1}: Quantity must be positive`);
                return false;
            }
            const start = new Date(op.actualStart).getTime();
            const end = new Date(op.actualEnd).getTime();
            if (end <= start) {
                this.error.set(`Operation ${i + 1}: End time must be after start time`);
                return false;
            }
        }

        return true;
    }

    /**
     * Save operations
     */
    save(): void {
        if (!this.validate()) return;

        this.loading.set(true);
        this.error.set(null);

        const request: UpdateExecutedOperationsRequest = {
            executedOperations: this.operations().map(op => ({
                operationId: op.operationId,
                cargoType: op.cargoType,
                quantity: op.quantity,
                actualDuration: op.actualDuration,
                resourcesUsed: op.resourcesUsed,
                actualStart: new Date(op.actualStart).toISOString(),
                actualEnd: new Date(op.actualEnd).toISOString(),
                status: op.status || 'STARTED',
                plannedOperationSequence: op.plannedOperationSequence,
                operationType: op.operationType
            })),
            operatorId: this.authService.userId() || 'unknown',
            operatorEmail: this.authService.userEmail() || 'unknown@example.com'
        };

        // Debug log
        console.log('Sending update request:', request);

        this.vveService.updateExecutedOperations(this.vve().id, request)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: () => {
                    this.success.set('Operations updated successfully');
                    setTimeout(() => {
                        this.closed.emit({ updated: true });
                    }, 1000);
                },
                error: (err) => {
                    console.error('Error updating operations:', err);
                    this.error.set(err.error?.message || 'Failed to update operations');
                }
            });
    }

    /**
     * Close dialog
     */
    close(): void {
        this.closed.emit({ updated: false });
    }
}

/**
 * Manage Incident Types Component
 * Main page for viewing and managing incident types catalog
 * User Story 4.1.12 - Using Spartan UI Components
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Spartan UI Imports (only available modules)
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
    lucidePlus,
    lucideEdit,
    lucideTrash2,
    lucideRefreshCw,
    lucideArrowLeft,
    lucideX,
    lucideAlertTriangle,
    lucideChevronLeft,
    lucideChevronRight
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { IncidentTypeService } from '@app/core/services/incident-type.service';
import {
    IncidentType,
    IncidentTypeSeverity,
    CreateIncidentTypeRequest,
    UpdateIncidentTypeRequest,
    SEVERITY_OPTIONS
} from '@app/domain/models/incident-type/incident-type.model';

@Component({
    selector: 'app-manage-incident-types',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmTableImports,
        ...HlmDialogImports,
        ...HlmIconImports,
        ...HlmSelectImports,
        ...BrnDialogImports,
        ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucidePlus,
            lucideEdit,
            lucideTrash2,
            lucideRefreshCw,
            lucideArrowLeft,
            lucideX,
            lucideAlertTriangle,
            lucideChevronLeft,
            lucideChevronRight
        })
    ],
    templateUrl: './manage-incident-types.component.html',
    styleUrls: ['./manage-incident-types.component.scss']
})
export class ManageIncidentTypesComponent implements OnInit {
    // Injections
    private incidentTypeService = inject(IncidentTypeService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State signals
    incidentTypes = signal<IncidentType[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filter state
    filterName = signal('');
    filterSeverity = signal<IncidentTypeSeverity | ''>('');

    // Pagination state
    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    // Selected type for edit/delete
    selectedType = signal<IncidentType | null>(null);

    // Form state
    formName = signal('');
    formDescription = signal('');
    formSeverity = signal<IncidentTypeSeverity>('MINOR');
    formParentId = signal<string | null>(null);
    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    nameTouched = signal(false);

    // Computed validation
    isNameInvalid = computed(() => {
        return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
    });

    isSeverityInvalid = computed(() => {
        return this.formSubmitted() && !this.formSeverity();
    });

    // Severity options for dropdowns
    severityOptions = SEVERITY_OPTIONS;

    // Computed: filtered list with hierarchical ordering (parents followed by their children)
    filteredTypes = computed(() => {
        let types = this.incidentTypes();

        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) {
            types = types.filter(t =>
                t.name.toLowerCase().includes(nameFilter) ||
                t.code.toLowerCase().includes(nameFilter)
            );
        }

        const severityFilter = this.filterSeverity();
        if (severityFilter) {
            types = types.filter(t => t.severity === severityFilter);
        }

        // Build hierarchical list: parent followed by its children
        return this.buildHierarchicalList(types);
    });

    // Computed: paginated list
    paginatedTypes = computed(() => {
        const types = this.filteredTypes();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        return types.slice(start, start + size);
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.filteredTypes().length / this.pageSize());
    });

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.filteredTypes().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    // Computed: available parents for dropdown (excluding current item if editing)
    availableParents = computed(() => {
        const types = this.incidentTypes();
        const currentCode = this.selectedType()?.code;

        // Filter out the current item and its descendants to prevent circular refs
        if (currentCode) {
            const descendants = this.getDescendants(currentCode, types);
            return types.filter(t => t.code !== currentCode && !descendants.includes(t.code));
        }

        return types;
    });

    ngOnInit(): void {
        this.loadIncidentTypes();
    }

    /**
     * Load incident types from backend
     */
    loadIncidentTypes(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        this.incidentTypeService.getIncidentTypesWithParentNames()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (types) => {
                    this.incidentTypes.set(types);
                },
                error: (err) => {
                    console.error('Error loading incident types:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Get descendants of a type (for preventing circular references)
     */
    private getDescendants(code: string, types: IncidentType[]): string[] {
        const children = types.filter(t => t.parentId === code);
        const descendants: string[] = [];

        children.forEach(child => {
            descendants.push(child.code);
            descendants.push(...this.getDescendants(child.code, types));
        });

        return descendants;
    }

    /**
     * Build hierarchical list with parents followed immediately by their children
     */
    private buildHierarchicalList(types: IncidentType[]): IncidentType[] {
        const result: IncidentType[] = [];
        const typeMap = new Map<string, IncidentType>();
        types.forEach(t => typeMap.set(t.code, t));

        // Get root types (no parent or parent not in current filtered list)
        const rootTypes = types.filter(t => !t.parentId || !typeMap.has(t.parentId));
        rootTypes.sort((a, b) => a.name.localeCompare(b.name));

        // Recursively add children under each parent
        const addTypeWithChildren = (type: IncidentType, depth: number) => {
            result.push({ ...type, _depth: depth } as IncidentType & { _depth: number });
            const children = types.filter(t => t.parentId === type.code);
            children.sort((a, b) => a.name.localeCompare(b.name));
            children.forEach(child => addTypeWithChildren(child, depth + 1));
        };

        rootTypes.forEach(t => addTypeWithChildren(t, 0));
        return result;
    }

    /**
     * Get depth level for indentation
     */
    getDepth(type: IncidentType): number {
        return (type as IncidentType & { _depth?: number })._depth || 0;
    }

    /**
     * Pagination: go to previous page
     */
    prevPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
        }
    }

    /**
     * Pagination: go to next page
     */
    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
        }
    }

    /**
     * Pagination: go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
        }
    }

    /**
     * Handle page size change - reset to page 1
     */
    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
    }

    /**
     * Open create dialog - reset form
     */
    openCreateDialog(): void {
        this.resetForm();
        this.selectedType.set(null);
    }

    /**
     * Open edit dialog - populate form with selected type data
     */
    openEditDialog(type: IncidentType): void {
        this.resetForm();
        this.selectedType.set(type);
        this.formName.set(type.name);
        this.formDescription.set(type.description || '');
        this.formSeverity.set(type.severity);
        this.formParentId.set(type.parentId);
    }

    /**
     * Open delete confirmation dialog
     */
    openDeleteDialog(type: IncidentType): void {
        this.selectedType.set(type);
    }

    /**
     * Reset form fields
     */
    private resetForm(): void {
        this.formName.set('');
        this.formDescription.set('');
        this.formSeverity.set('MINOR');
        this.formParentId.set(null);
        this.formSubmitted.set(false);
        this.nameTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new incident type
     */
    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isNameInvalid() || this.isSeverityInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const request: CreateIncidentTypeRequest = {
            name: this.formName(),
            description: this.formDescription() || undefined,
            severity: this.formSeverity(),
            parentId: this.formParentId() || undefined
        };

        this.incidentTypeService.createIncidentType(request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (created) => {
                    this.successMessage.set(`Incident type "${created.name}" created successfully`);
                    ctx.close();
                    this.loadIncidentTypes();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating incident type:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Update incident type
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedType();
        if (!selected) {
            return;
        }

        this.formSubmitted.set(true);
        if (this.isNameInvalid() || this.isSeverityInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const request: UpdateIncidentTypeRequest = {
            name: this.formName(),
            description: this.formDescription(),
            severity: this.formSeverity(),
            parentId: this.formParentId()
        };

        this.incidentTypeService.updateIncidentType(selected.code, request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (updated) => {
                    this.successMessage.set(`Incident type "${updated.name}" updated successfully`);
                    ctx.close();
                    this.loadIncidentTypes();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating incident type:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Delete incident type
     */
    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedType();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.incidentTypeService.deleteIncidentType(selected.code)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('incident_type_deleted_success').replace('{name}', selected.name);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadIncidentTypes();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting incident type:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    /**
     * Clear filters
     */
    clearFilters(): void {
        this.filterName.set('');
        this.filterSeverity.set('');
    }

    /**
     * Get severity badge class
     */
    getSeverityClass(severity: IncidentTypeSeverity): string {
        switch (severity) {
            case 'MINOR':
                return 'bg-green-100 text-green-800';
            case 'MAJOR':
                return 'bg-orange-100 text-orange-800';
            case 'CRITICAL':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    /**
     * Get severity label
     */
    getSeverityLabel(severity: IncidentTypeSeverity): string {
        const option = this.severityOptions.find(o => o.value === severity);
        return option?.label || severity;
    }

    /**
     * Navigate back
     */
    onBack(): void {
        window.history.back();
    }

    /**
     * Extract error message from HTTP error
     */
    private getErrorMessage(err: unknown): string {
        const error = err as { error?: { message?: string }; message?: string };
        if (error.error?.message) {
            if (error.error.message === 'Cannot delete incident type with children. Delete child types first.') {
                return this.t.translate('error_cannot_delete_parent');
            }
            return error.error.message;
        }
        if (error.message) {
            if (error.message === 'Cannot delete incident type with children. Delete child types first.') {
                return this.t.translate('error_cannot_delete_parent');
            }
            return error.message;
        }
        return 'An error occurred';
    }
}

/**
 * Manage Resources Component
 * Main page for viewing and managing physical resources
 * Using Spartan UI Components
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Spartan UI Imports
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
    lucideChevronRight,
    lucideCog
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { ResourcesService } from '@app/core/services/resources.service';

export interface PhysicalResource {
    code: string;
    description: string;
    type: string;
    status: string;
    containersPerHour?: number;
    containersPerTrip?: number;
    avgSpeedPerHour?: number;
    assignedArea?: string;
    setupTimeMinutes?: number;
    requiredQualifications?: string[];
}

@Component({
    selector: 'app-manage-resources',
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
            lucideChevronRight,
            lucideCog
        })
    ],
    templateUrl: './manage-resources.component.html',
    styleUrls: ['./manage-resources.component.scss']
})
export class ManageResourcesComponent implements OnInit {
    private resourceService = inject(ResourcesService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    // State signals
    resources = signal<PhysicalResource[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filter state
    filterType = signal('');
    filterStatus = signal('');

    // Pagination state
    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    // Selected resource for edit
    selectedResource = signal<PhysicalResource | null>(null);

    // Form state
    formDescription = signal('');
    formType = signal('');
    formStatus = signal('');
    formContainersPerHour = signal<number | null>(null);
    formContainersPerTrip = signal<number | null>(null);
    formAvgSpeedPerHour = signal<number | null>(null);
    formAssignedArea = signal('');
    formSetupTimeMinutes = signal<number | null>(null);

    // Status options
    statusOptions = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];
    typeOptions = ['STS_CRANE', 'RTG_CRANE', 'REACH_STACKER', 'FORKLIFT', 'TRUCK'];

    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    descriptionTouched = signal(false);
    typeTouched = signal(false);

    isDescriptionInvalid = computed(() => {
        return (this.descriptionTouched() || this.formSubmitted()) && !this.formDescription().trim();
    });

    isTypeInvalid = computed(() => {
        return (this.typeTouched() || this.formSubmitted()) && !this.formType().trim();
    });

    // Computed: filtered list
    filteredResources = computed(() => {
        let res = this.resources();

        const typeFilter = this.filterType().toLowerCase();
        if (typeFilter) {
            res = res.filter(r => r.type.toLowerCase().includes(typeFilter));
        }

        const statusFilter = this.filterStatus().toLowerCase();
        if (statusFilter) {
            res = res.filter(r => r.status.toLowerCase().includes(statusFilter));
        }

        return res.sort((a, b) => a.code.localeCompare(b.code));
    });

    // Computed: paginated list
    paginatedResources = computed(() => {
        const res = this.filteredResources();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        return res.slice(start, start + size);
    });

    totalPages = computed(() => Math.ceil(this.filteredResources().length / this.pageSize()));

    pageInfo = computed(() => {
        const total = this.filteredResources().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadResources();
    }

    loadResources(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        this.resourceService.searchPhysicalResources()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (res) => this.resources.set(res),
                error: (err) => {
                    console.error('Error loading resources:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    prevPage(): void {
        if (this.currentPage() > 1) this.currentPage.update(p => p - 1);
    }

    nextPage(): void {
        if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1);
    }

    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page);
    }

    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
    }

    openCreateDialog(): void {
        this.resetForm();
        this.selectedResource.set(null);
    }

    openEditDialog(resource: PhysicalResource): void {
        this.resetForm();
        this.selectedResource.set(resource);
        this.formDescription.set(resource.description || '');
        this.formType.set(resource.type || '');
        this.formStatus.set(resource.status || '');
        this.formContainersPerHour.set(resource.containersPerHour || null);
        this.formContainersPerTrip.set(resource.containersPerTrip || null);
        this.formAvgSpeedPerHour.set(resource.avgSpeedPerHour || null);
        this.formAssignedArea.set(resource.assignedArea || '');
        this.formSetupTimeMinutes.set(resource.setupTimeMinutes || null);
    }

    openDeleteDialog(resource: PhysicalResource): void {
        this.selectedResource.set(resource);
    }

    private resetForm(): void {
        this.formDescription.set('');
        this.formType.set('');
        this.formStatus.set('');
        this.formContainersPerHour.set(null);
        this.formContainersPerTrip.set(null);
        this.formAvgSpeedPerHour.set(null);
        this.formAssignedArea.set('');
        this.formSetupTimeMinutes.set(null);
        this.formSubmitted.set(false);
        this.descriptionTouched.set(false);
        this.typeTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isDescriptionInvalid() || this.isTypeInvalid()) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body = {
            description: this.formDescription(),
            type: this.formType(),
            status: this.formStatus() || 'ACTIVE',
            containersPerHour: this.formContainersPerHour(),
            containersPerTrip: this.formContainersPerTrip(),
            avgSpeedPerHour: this.formAvgSpeedPerHour(),
            assignedArea: this.formAssignedArea() || undefined,
            setupTimeMinutes: this.formSetupTimeMinutes() || 0
        };

        this.resourceService.createPhysicalResource({ body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating_resource'));
                    ctx.close();
                    this.loadResources();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating resource:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedResource();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body: any = {};
        if (this.formDescription()) body.description = this.formDescription();
        if (this.formType()) body.type = this.formType();
        if (this.formStatus()) body.status = this.formStatus();
        if (this.formContainersPerHour()) body.containersPerHour = this.formContainersPerHour();
        if (this.formContainersPerTrip()) body.containersPerTrip = this.formContainersPerTrip();
        if (this.formAvgSpeedPerHour()) body.avgSpeedPerHour = this.formAvgSpeedPerHour();
        if (this.formAssignedArea()) body.assignedArea = this.formAssignedArea();
        if (this.formSetupTimeMinutes() !== null) body.setupTimeMinutes = this.formSetupTimeMinutes();

        this.resourceService.updatePhysicalResource({ code: selected.code, body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating_resource'));
                    ctx.close();
                    this.loadResources();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating resource:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    clearFilters(): void {
        this.filterType.set('');
        this.filterStatus.set('');
        this.currentPage.set(1);
    }

    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedResource();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.resourceService.deletePhysicalResource(selected.code)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('resource_deleted_success').replace('{code}', selected.code);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadResources();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting resource:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    getStatusClass(status: string): string {
        switch (status) {
            case 'ACTIVE': return 'bg-green-100 text-green-800';
            case 'INACTIVE': return 'bg-red-100 text-red-800';
            case 'MAINTENANCE': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    onBack(): void {
        window.history.back();
    }

    private getErrorMessage(err: unknown): string {
        const error = err as { error?: { message?: string; Message?: string; Errors?: string[] }; message?: string };
        if (error.error?.Errors?.length) return error.error.Errors[0];
        if (error.error?.Message) return error.error.Message;
        if (error.error?.message) return error.error.message;
        if (error.message) return error.message;
        return 'An error occurred';
    }
}

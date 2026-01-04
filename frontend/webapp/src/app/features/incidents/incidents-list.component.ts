/**
 * Incidents List Component
 * Main page for viewing and managing incidents
 * User Story 4.1.13
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { forkJoin } from 'rxjs';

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
    lucideRefreshCw,
    lucideArrowLeft,
    lucideX,
    lucideAlertTriangle,
    lucideChevronLeft,
    lucideChevronRight,
    lucideCheck,
    lucideLink,
    lucideUnlink,
    lucideTrash2
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { IncidentService } from '@app/core/services/incident.service';
import { IncidentTypeService } from '@app/core/services/incident-type.service';
import {
    Incident,
    CreateIncidentRequest,
    UpdateIncidentRequest,
    ResolveIncidentRequest,
    IncidentFilters,
    IncidentSeverity,
    IncidentStatus,
    VveAssociationType,
    SEVERITY_OPTIONS,
    STATUS_OPTIONS,
    VVE_ASSOCIATION_OPTIONS
} from '@app/domain/models/incident/incident.model';
import { IncidentType } from '@app/domain/models/incident-type/incident-type.model';
import { AuthService } from '@app/core/auth.service';

@Component({
    selector: 'app-incidents-list',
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
            lucideRefreshCw,
            lucideArrowLeft,
            lucideX,
            lucideAlertTriangle,
            lucideChevronLeft,
            lucideChevronRight,
            lucideCheck,
            lucideLink,
            lucideUnlink,
            lucideTrash2
        })
    ],
    templateUrl: './incidents-list.component.html',
    styleUrls: ['./incidents-list.component.scss']
})
export class IncidentsListComponent implements OnInit {
    // Injections
    private incidentService = inject(IncidentService);
    private incidentTypeService = inject(IncidentTypeService);
    private authService = inject(AuthService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State signals
    incidents = signal<Incident[]>([]);
    incidentTypes = signal<IncidentType[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filter state
    filterDescription = signal('');
    filterIncidentTypeId = signal('');
    filterSeverity = signal<IncidentSeverity | ''>('');
    filterStatus = signal<IncidentStatus | ''>('');
    filterIsActive = signal<boolean | null>(null);
    filterStartTimeAfter = signal('');
    filterStartTimeBefore = signal('');
    filterVesselImo = signal('');

    // Pagination state
    currentPage = signal(1);
    pageSize = signal(10);
    totalItems = signal(0);
    pageSizeOptions = [5, 10, 20, 50];

    /**
     * Handle page size change - reset to page 1
     */
    onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.currentPage.set(1);
        this.loadIncidents();
    }

    /**
     * Go to specific page
     */
    goToPage(page: number): void {
        if (page >= 1 && page <= this.totalPages()) {
            this.currentPage.set(page);
            this.loadIncidents();
        }
    }

    // Selected incident for operations
    selectedIncident = signal<Incident | null>(null);

    // Form mode: 'create' or 'edit'
    formMode = signal<'create' | 'edit'>('create');

    // Form state for create/edit
    formIncidentTypeId = signal('');
    formDescription = signal('');
    formStartTime = signal('');
    formVveAssociationType = signal<VveAssociationType>('SPECIFIC');
    formAffectedVveIds = signal('');
    formSubmitting = signal(false);

    // Form state for resolve
    formEndTime = signal('');

    // Options
    severityOptions = SEVERITY_OPTIONS;
    statusOptions = STATUS_OPTIONS;
    vveAssociationOptions = VVE_ASSOCIATION_OPTIONS;

    // Computed: get severity from selected incident type
    selectedTypeSeverity = computed(() => {
        const typeId = this.formIncidentTypeId();
        if (!typeId) return null;
        const type = this.incidentTypes().find(t => t.code === typeId);
        return type?.severity || null;
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.totalItems() / this.pageSize());
    });

    // Computed: page info
    pageInfo = computed(() => {
        const total = this.totalItems();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadIncidentTypes();
        this.loadIncidents();
    }

    /**
     * Load incident types for dropdown
     */
    loadIncidentTypes(): void {
        console.log('[IncidentsListComponent] Loading incident types...');
        this.incidentTypeService.getIncidentTypes().subscribe({
            next: (types) => {
                console.log('[IncidentsListComponent] Received incident types:', types?.length || 0, types);
                this.incidentTypes.set(types || []);
            },
            error: (err) => {
                console.error('[IncidentsListComponent] Error loading incident types:', err);
            }
        });
    }

    /**
     * Load incidents with current filters
     */
    loadIncidents(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        const filters: IncidentFilters = {};
        if (this.filterDescription()) filters.description = this.filterDescription();
        if (this.filterIncidentTypeId()) filters.incidentTypeId = this.filterIncidentTypeId();
        if (this.filterSeverity()) filters.severity = this.filterSeverity() as IncidentSeverity;
        if (this.filterStatus()) filters.status = this.filterStatus() as IncidentStatus;
        if (this.filterIsActive() !== null) filters.isActive = this.filterIsActive()!;
        if (this.filterStartTimeAfter()) filters.startTimeAfter = new Date(this.filterStartTimeAfter()).toISOString();
        if (this.filterStartTimeBefore()) filters.startTimeBefore = new Date(this.filterStartTimeBefore()).toISOString();
        if (this.filterVesselImo()) filters.vesselImo = this.filterVesselImo();

        this.incidentService.getAll(filters, this.currentPage(), this.pageSize())
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (result) => {
                    // Enrich with incident type names
                    const types = this.incidentTypes();
                    const enriched = result.data.map(inc => ({
                        ...inc,
                        incidentTypeName: types.find(t => t.code === inc.incidentTypeId)?.name || inc.incidentTypeId
                    }));
                    this.incidents.set(enriched);
                    this.totalItems.set(result.pagination.total);
                },
                error: (err) => {
                    console.error('Error loading incidents:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Apply filters - reset to page 1
     */
    applyFilters(): void {
        this.currentPage.set(1);
        this.loadIncidents();
    }

    /**
     * Clear filters
     */
    clearFilters(): void {
        this.filterDescription.set('');
        this.filterIncidentTypeId.set('');
        this.filterSeverity.set('');
        this.filterStatus.set('');
        this.filterIsActive.set(null);
        this.filterStartTimeAfter.set('');
        this.filterStartTimeBefore.set('');
        this.filterVesselImo.set('');
        this.currentPage.set(1);
        this.loadIncidents();
    }

    /**
     * Filter by active status
     */
    setActiveFilter(value: boolean | null): void {
        this.filterIsActive.set(value);
        this.applyFilters();
    }

    /**
     * Pagination: previous page
     */
    prevPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
            this.loadIncidents();
        }
    }

    /**
     * Pagination: next page
     */
    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
            this.loadIncidents();
        }
    }

    /**
     * Open create dialog - reset form
     */
    openCreateDialog(): void {
        this.resetForm();
        this.formMode.set('create');
        this.selectedIncident.set(null);
        // Set default start time to now
        this.formStartTime.set(new Date().toISOString().slice(0, 16));
    }

    /**
     * Open edit dialog - populate form with incident data
     */
    openEditDialog(incident: Incident): void {
        this.resetForm();
        this.formMode.set('edit');
        this.selectedIncident.set(incident);
        this.formIncidentTypeId.set(incident.incidentTypeId);
        this.formDescription.set(incident.description);
        this.formStartTime.set(incident.startTime.slice(0, 16));
        this.formVveAssociationType.set(incident.vveAssociationType);
        this.formAffectedVveIds.set(incident.affectedVveIds.join(', '));
    }

    /**
     * Reset create form
     */
    private resetForm(): void {
        this.formIncidentTypeId.set('');
        this.formDescription.set('');
        this.formStartTime.set('');
        this.formVveAssociationType.set('SPECIFIC');
        this.formAffectedVveIds.set('');
        this.formEndTime.set('');
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new incident
     */
    onCreate(ctx: { close: () => void }): void {
        if (!this.formIncidentTypeId() || !this.formDescription() || !this.formStartTime()) {
            this.errorMessage.set('Please fill in all required fields');
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const user = this.authService.userName() || 'unknown';
        const vveIds = this.formAffectedVveIds().split(',').map(s => s.trim()).filter(s => s.length > 0);

        // Get severity from incident type
        const selectedType = this.incidentTypes().find(t => t.code === this.formIncidentTypeId());
        const severity = selectedType?.severity || 'MINOR';

        const request: CreateIncidentRequest = {
            incidentTypeId: this.formIncidentTypeId(),
            startTime: new Date(this.formStartTime()).toISOString(),
            severity: severity as IncidentSeverity,
            description: this.formDescription(),
            vveAssociationType: this.formVveAssociationType(),
            affectedVveIds: vveIds.length > 0 ? vveIds : undefined,
            createdBy: user
        };

        console.log('Creating incident with request:', request);

        this.incidentService.create(request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (created) => {
                    this.successMessage.set(`Incident ${created.id} created successfully`);
                    ctx.close();
                    this.loadIncidents();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating incident:', err);
                    console.error('Error details:', JSON.stringify(err, null, 2));
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Open resolve dialog
     */
    openResolveDialog(incident: Incident): void {
        this.selectedIncident.set(incident);
        this.formEndTime.set(new Date().toISOString().slice(0, 16));
    }

    /**
     * Update an existing incident
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedIncident();
        if (!selected || !this.formIncidentTypeId() || !this.formDescription()) {
            this.errorMessage.set('Please fill in all required fields');
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const vveIds = this.formAffectedVveIds().split(',').map(s => s.trim()).filter(s => s.length > 0);

        // Get severity from incident type
        const selectedType = this.incidentTypes().find(t => t.code === this.formIncidentTypeId());
        const severity = selectedType?.severity || selected.severity;

        const request: UpdateIncidentRequest = {
            incidentTypeId: this.formIncidentTypeId(),
            startTime: new Date(this.formStartTime()).toISOString(),
            severity: severity as IncidentSeverity,
            description: this.formDescription(),
            vveAssociationType: this.formVveAssociationType(),
            affectedVveIds: vveIds.length > 0 ? vveIds : []
        };

        this.incidentService.update(selected.id, request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (updated) => {
                    this.successMessage.set(`Incident ${updated.id} updated successfully`);
                    ctx.close();
                    this.loadIncidents();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating incident:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Resolve incident
     */
    onResolve(ctx: { close: () => void }): void {
        const selected = this.selectedIncident();
        if (!selected || !this.formEndTime()) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const request: ResolveIncidentRequest = {
            endTime: new Date(this.formEndTime()).toISOString()
        };

        this.incidentService.resolve(selected.id, request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (resolved) => {
                    this.successMessage.set(`Incident ${resolved.id} resolved. Duration: ${resolved.durationMinutes} minutes`);
                    ctx.close();
                    this.loadIncidents();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error resolving incident:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Get severity badge class
     */
    getSeverityClass(severity: IncidentSeverity): string {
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
     * Get status badge class
     */
    getStatusClass(status: IncidentStatus): string {
        switch (status) {
            case 'OPEN':
                return 'bg-blue-100 text-blue-800';
            case 'IN_PROGRESS':
                return 'bg-purple-100 text-purple-800';
            case 'RESOLVED':
                return 'bg-green-100 text-green-800';
            case 'CLOSED':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    /**
     * Format date for display
     */
    formatDate(dateStr: string | null): string {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleString();
    }

    /**
     * Format duration for display
     */
    formatDuration(minutes: number | null): string {
        if (minutes === null) return '-';
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    }

    /**
     * Navigate back
     */
    onBack(): void {
        window.history.back();
    }

    /**
     * Open delete dialog
     */
    openDeleteDialog(incident: Incident): void {
        this.selectedIncident.set(incident);
        this.errorMessage.set(null);
    }

    /**
     * Delete an incident
     */
    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedIncident();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.incidentService.delete(selected.id)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('incident_deleted_success') || 'Incident deleted successfully');
                    ctx.close();
                    this.loadIncidents();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting incident:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Extract error message
     */
    private getErrorMessage(err: unknown): string {
        const error = err as { error?: { message?: string; error?: string }; message?: string; status?: number; statusText?: string };

        // Check for HTTP status codes
        if (error.status === 401) {
            return 'Authentication required. Please log in again.';
        }
        if (error.status === 403) {
            return 'Access denied. You do not have permission to perform this action.';
        }
        if (error.status === 0 || error.statusText === 'Unknown Error') {
            return 'Cannot connect to the server. Please ensure the OEM backend is running on port 3000.';
        }

        return error.error?.message || error.error?.error || error.message || 'An error occurred';
    }
}

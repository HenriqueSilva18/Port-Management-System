/**
 * Manage Storage Areas Component
 * Using Spartan UI Components
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { provideIcons } from '@ng-icons/core';
import {
    lucidePlus, lucideEdit, lucideTrash2, lucideRefreshCw, lucideArrowLeft, lucideX,
    lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideWarehouse
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { StorageAreasService } from '@app/core/services/storage-areas.service';

export interface StorageArea {
    id: string;
    name: string;
    location: string;
    type: string;
    maximumCapacityTEUs: number;
    currentOccupancyTEUs: number;
}

@Component({
    selector: 'app-manage-storage-areas',
    standalone: true,
    imports: [
        CommonModule, FormsModule,
        ...HlmButtonImports, ...HlmTableImports, ...HlmDialogImports,
        ...HlmIconImports, ...HlmSelectImports, ...BrnDialogImports, ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucidePlus, lucideEdit, lucideTrash2, lucideRefreshCw, lucideArrowLeft, lucideX,
            lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideWarehouse
        })
    ],
    templateUrl: './manage-storage-areas.component.html',
    styleUrls: ['./manage-storage-areas.component.scss']
})
export class ManageStorageAreasComponent implements OnInit {
    private storageAreaService = inject(StorageAreasService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    storageAreas = signal<StorageArea[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    filterName = signal('');
    filterLocation = signal('');

    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    selectedStorageArea = signal<StorageArea | null>(null);

    formName = signal('');
    formLocation = signal('');
    formType = signal('');
    formMaxCapacity = signal<number | null>(null);
    formCurrentOccupancy = signal<number | null>(null);

    formSubmitting = signal(false);
    formSubmitted = signal(false);
    nameTouched = signal(false);
    locationTouched = signal(false);
    typeTouched = signal(false);

    isNameInvalid = computed(() => (this.nameTouched() || this.formSubmitted()) && !this.formName().trim());
    isLocationInvalid = computed(() => (this.locationTouched() || this.formSubmitted()) && !this.formLocation().trim());
    isTypeInvalid = computed(() => (this.typeTouched() || this.formSubmitted()) && !this.formType().trim());

    filteredStorageAreas = computed(() => {
        let areas = this.storageAreas();
        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) areas = areas.filter(a => a.name.toLowerCase().includes(nameFilter));
        const locationFilter = this.filterLocation().toLowerCase();
        if (locationFilter) areas = areas.filter(a => a.location.toLowerCase().includes(locationFilter));
        return areas.sort((a, b) => a.id.localeCompare(b.id));
    });

    paginatedStorageAreas = computed(() => {
        const areas = this.filteredStorageAreas();
        const start = (this.currentPage() - 1) * this.pageSize();
        return areas.slice(start, start + this.pageSize());
    });

    totalPages = computed(() => Math.ceil(this.filteredStorageAreas().length / this.pageSize()));

    pageInfo = computed(() => {
        const total = this.filteredStorageAreas().length;
        const start = Math.min((this.currentPage() - 1) * this.pageSize() + 1, total);
        const end = Math.min(this.currentPage() * this.pageSize(), total);
        return { start, end, total };
    });

    ngOnInit(): void { this.loadStorageAreas(); }

    loadStorageAreas(): void {
        this.errorMessage.set(null);
        this.loading.set(true);
        this.storageAreaService.getAllStorageAreas()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (areas) => this.storageAreas.set(areas),
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    prevPage(): void { if (this.currentPage() > 1) this.currentPage.update(p => p - 1); }
    nextPage(): void { if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1); }
    goToPage(page: number): void { if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page); }
    onPageSizeChange(size: number): void { this.pageSize.set(size); this.currentPage.set(1); }

    openCreateDialog(): void { this.resetForm(); this.selectedStorageArea.set(null); }

    openEditDialog(area: StorageArea): void {
        this.resetForm();
        this.selectedStorageArea.set(area);
        this.formName.set(area.name);
        this.formLocation.set(area.location);
        this.formType.set(area.type);
        this.formMaxCapacity.set(area.maximumCapacityTEUs);
        this.formCurrentOccupancy.set(area.currentOccupancyTEUs);
    }

    openDeleteDialog(area: StorageArea): void {
        this.selectedStorageArea.set(area);
    }

    private resetForm(): void {
        this.formName.set(''); this.formLocation.set(''); this.formType.set('');
        this.formMaxCapacity.set(null); this.formCurrentOccupancy.set(null);
        this.formSubmitted.set(false); this.nameTouched.set(false);
        this.locationTouched.set(false); this.typeTouched.set(false);
        this.errorMessage.set(null); this.successMessage.set(null);
    }

    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isNameInvalid() || this.isLocationInvalid() || this.isTypeInvalid()) return;

        this.formSubmitting.set(true);
        const body = {
            name: this.formName(), location: this.formLocation(), type: this.formType(),
            maximumCapacityTEUs: this.formMaxCapacity() || 0,
            currentOccupancyTEUs: this.formCurrentOccupancy() || 0
        };

        this.storageAreaService.createStorageArea({ body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating_storage_area'));
                    ctx.close(); this.loadStorageAreas();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedStorageArea();
        if (!selected) return;

        this.formSubmitting.set(true);
        const body: any = {};
        if (this.formName()) body.name = this.formName();
        if (this.formLocation()) body.location = this.formLocation();
        if (this.formType()) body.type = this.formType();
        if (this.formMaxCapacity() !== null) body.maximumCapacityTEUs = this.formMaxCapacity();
        if (this.formCurrentOccupancy() !== null) body.currentOccupancyTEUs = this.formCurrentOccupancy();

        this.storageAreaService.updateStorageArea({ id: selected.id, body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating_storage_area'));
                    ctx.close(); this.loadStorageAreas();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    clearFilters(): void { this.filterName.set(''); this.filterLocation.set(''); this.currentPage.set(1); }

    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedStorageArea();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.storageAreaService.deleteStorageArea(selected.id)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('storage_area_deleted_success').replace('{name}', selected.name);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadStorageAreas();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting storage area:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    onBack(): void { window.history.back(); }

    getOccupancyClass(area: StorageArea): string {
        const ratio = area.currentOccupancyTEUs / area.maximumCapacityTEUs;
        if (ratio >= 0.9) return 'bg-red-100 text-red-800';
        if (ratio >= 0.7) return 'bg-yellow-100 text-yellow-800';
        return 'bg-green-100 text-green-800';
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

/**
 * Manage Vessels Component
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
    lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideShip
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { VesselsService } from '@app/core/services/vessels.service';

export interface VesselRecord {
    imo: string;
    name: string;
    owner?: string;
    vesselTypeName?: string;
    country?: string;
}

@Component({
    selector: 'app-manage-vessels',
    standalone: true,
    imports: [
        CommonModule, FormsModule,
        ...HlmButtonImports, ...HlmTableImports, ...HlmDialogImports,
        ...HlmIconImports, ...HlmSelectImports, ...BrnDialogImports, ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucidePlus, lucideEdit, lucideTrash2, lucideRefreshCw, lucideArrowLeft, lucideX,
            lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideShip
        })
    ],
    templateUrl: './manage-vessels.component.html',
    styleUrls: ['./manage-vessels.component.scss']
})
export class ManageVesselsComponent implements OnInit {
    private vesselService = inject(VesselsService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    vessels = signal<VesselRecord[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    filterImo = signal('');
    filterName = signal('');

    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    selectedVessel = signal<VesselRecord | null>(null);

    formImo = signal('');
    formName = signal('');
    formOwner = signal('');
    formVesselTypeName = signal('');
    formCountry = signal('');

    formSubmitting = signal(false);
    formSubmitted = signal(false);
    imoTouched = signal(false);
    nameTouched = signal(false);

    isImoInvalid = computed(() => (this.imoTouched() || this.formSubmitted()) && !this.formImo().trim());
    isNameInvalid = computed(() => (this.nameTouched() || this.formSubmitted()) && !this.formName().trim());

    filteredVessels = computed(() => {
        let v = this.vessels();
        const imoFilter = this.filterImo().toLowerCase();
        if (imoFilter) v = v.filter(x => x.imo.toLowerCase().includes(imoFilter));
        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) v = v.filter(x => x.name.toLowerCase().includes(nameFilter));
        return v.sort((a, b) => a.imo.localeCompare(b.imo));
    });

    paginatedVessels = computed(() => {
        const v = this.filteredVessels();
        const start = (this.currentPage() - 1) * this.pageSize();
        return v.slice(start, start + this.pageSize());
    });

    totalPages = computed(() => Math.ceil(this.filteredVessels().length / this.pageSize()));

    pageInfo = computed(() => {
        const total = this.filteredVessels().length;
        const start = Math.min((this.currentPage() - 1) * this.pageSize() + 1, total);
        const end = Math.min(this.currentPage() * this.pageSize(), total);
        return { start, end, total };
    });

    ngOnInit(): void { this.loadVessels(); }

    loadVessels(): void {
        this.errorMessage.set(null);
        this.loading.set(true);
        this.vesselService.getVesselRecords()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (v) => this.vessels.set(v),
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    prevPage(): void { if (this.currentPage() > 1) this.currentPage.update(p => p - 1); }
    nextPage(): void { if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1); }
    goToPage(page: number): void { if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page); }
    onPageSizeChange(size: number): void { this.pageSize.set(size); this.currentPage.set(1); }

    openCreateDialog(): void { this.resetForm(); this.selectedVessel.set(null); }

    openEditDialog(vessel: VesselRecord): void {
        this.resetForm();
        this.selectedVessel.set(vessel);
        this.formImo.set(vessel.imo);
        this.formName.set(vessel.name);
        this.formOwner.set(vessel.owner || '');
        this.formVesselTypeName.set(vessel.vesselTypeName || '');
        this.formCountry.set(vessel.country || '');
    }

    openDeleteDialog(vessel: VesselRecord): void {
        this.selectedVessel.set(vessel);
    }

    private resetForm(): void {
        this.formImo.set(''); this.formName.set(''); this.formOwner.set('');
        this.formVesselTypeName.set(''); this.formCountry.set('');
        this.formSubmitted.set(false); this.imoTouched.set(false); this.nameTouched.set(false);
        this.errorMessage.set(null); this.successMessage.set(null);
    }

    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isImoInvalid() || this.isNameInvalid()) return;

        this.formSubmitting.set(true);
        const body = {
            imo: this.formImo(), name: this.formName(), owner: this.formOwner() || undefined,
            vesselTypeName: this.formVesselTypeName() || undefined, country: this.formCountry() || undefined
        };

        this.vesselService.createVesselRecord(body)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating_vessel'));
                    ctx.close(); this.loadVessels();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedVessel();
        if (!selected) return;

        this.formSubmitting.set(true);
        const body: any = {};
        if (this.formName()) body.name = this.formName();
        if (this.formOwner()) body.owner = this.formOwner();
        if (this.formVesselTypeName()) body.vesselTypeName = this.formVesselTypeName();
        if (this.formCountry()) body.country = this.formCountry();

        this.vesselService.updateVesselRecord(selected.imo, body)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating_vessel'));
                    ctx.close(); this.loadVessels();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    clearFilters(): void { this.filterImo.set(''); this.filterName.set(''); this.currentPage.set(1); }

    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedVessel();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.vesselService.deleteVesselRecord(selected.imo)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('vessel_deleted_success').replace('{name}', selected.name);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadVessels();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting vessel:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    onBack(): void { window.history.back(); }

    private getErrorMessage(err: unknown): string {
        const error = err as { error?: { message?: string; Message?: string; Errors?: string[] }; message?: string };
        if (error.error?.Errors?.length) return error.error.Errors[0];
        if (error.error?.Message) return error.error.Message;
        if (error.error?.message) return error.error.message;
        if (error.message) return error.message;
        return 'An error occurred';
    }
}

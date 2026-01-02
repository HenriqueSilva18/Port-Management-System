/**
 * Manage Organizations Component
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
    lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideBuilding
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { OrganizationsService } from '@app/core/services/organizations.service';

export interface Organization {
    id: string;
    legalName: string;
    alternativeName: string;
    taxNumber: string;
    address?: { street: string; city: string; postalCode: string; country: string };
    representatives?: any[];
}

@Component({
    selector: 'app-manage-organizations',
    standalone: true,
    imports: [
        CommonModule, FormsModule,
        ...HlmButtonImports, ...HlmTableImports, ...HlmDialogImports,
        ...HlmIconImports, ...HlmSelectImports, ...BrnDialogImports, ...BrnSelectImports
    ],
    providers: [
        provideIcons({
            lucidePlus, lucideEdit, lucideTrash2, lucideRefreshCw, lucideArrowLeft, lucideX,
            lucideAlertTriangle, lucideChevronLeft, lucideChevronRight, lucideBuilding
        })
    ],
    templateUrl: './manage-organizations.component.html',
    styleUrls: ['./manage-organizations.component.scss']
})
export class ManageOrganizationsComponent implements OnInit {
    private organizationService = inject(OrganizationsService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    organizations = signal<Organization[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    filterName = signal('');
    filterTaxNumber = signal('');

    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    selectedOrganization = signal<Organization | null>(null);

    formLegalName = signal('');
    formAlternativeName = signal('');
    formTaxNumber = signal('');
    formStreet = signal('');
    formCity = signal('');
    formPostalCode = signal('');
    formCountry = signal('');

    formSubmitting = signal(false);
    formSubmitted = signal(false);
    legalNameTouched = signal(false);
    taxNumberTouched = signal(false);

    isLegalNameInvalid = computed(() => (this.legalNameTouched() || this.formSubmitted()) && !this.formLegalName().trim());
    isTaxNumberInvalid = computed(() => (this.taxNumberTouched() || this.formSubmitted()) && !this.formTaxNumber().trim());

    filteredOrganizations = computed(() => {
        let orgs = this.organizations();
        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) orgs = orgs.filter(o => o.legalName.toLowerCase().includes(nameFilter) || o.alternativeName?.toLowerCase().includes(nameFilter));
        const taxFilter = this.filterTaxNumber().toLowerCase();
        if (taxFilter) orgs = orgs.filter(o => o.taxNumber.toLowerCase().includes(taxFilter));
        return orgs.sort((a, b) => a.legalName.localeCompare(b.legalName));
    });

    paginatedOrganizations = computed(() => {
        const orgs = this.filteredOrganizations();
        const start = (this.currentPage() - 1) * this.pageSize();
        return orgs.slice(start, start + this.pageSize());
    });

    totalPages = computed(() => Math.ceil(this.filteredOrganizations().length / this.pageSize()));

    pageInfo = computed(() => {
        const total = this.filteredOrganizations().length;
        const start = Math.min((this.currentPage() - 1) * this.pageSize() + 1, total);
        const end = Math.min(this.currentPage() * this.pageSize(), total);
        return { start, end, total };
    });

    ngOnInit(): void { this.loadOrganizations(); }

    loadOrganizations(): void {
        this.errorMessage.set(null);
        this.loading.set(true);
        this.organizationService.getAllOrganizations()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (orgs) => this.organizations.set(orgs),
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    prevPage(): void { if (this.currentPage() > 1) this.currentPage.update(p => p - 1); }
    nextPage(): void { if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1); }
    goToPage(page: number): void { if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page); }
    onPageSizeChange(size: number): void { this.pageSize.set(size); this.currentPage.set(1); }

    openCreateDialog(): void { this.resetForm(); this.selectedOrganization.set(null); }

    openEditDialog(org: Organization): void {
        this.resetForm();
        this.selectedOrganization.set(org);
        this.formLegalName.set(org.legalName);
        this.formAlternativeName.set(org.alternativeName || '');
        this.formTaxNumber.set(org.taxNumber);
        this.formStreet.set(org.address?.street || '');
        this.formCity.set(org.address?.city || '');
        this.formPostalCode.set(org.address?.postalCode || '');
        this.formCountry.set(org.address?.country || '');
    }

    openDeleteDialog(org: Organization): void {
        this.selectedOrganization.set(org);
    }

    private resetForm(): void {
        this.formLegalName.set(''); this.formAlternativeName.set(''); this.formTaxNumber.set('');
        this.formStreet.set(''); this.formCity.set(''); this.formPostalCode.set(''); this.formCountry.set('');
        this.formSubmitted.set(false); this.legalNameTouched.set(false); this.taxNumberTouched.set(false);
        this.errorMessage.set(null); this.successMessage.set(null);
    }

    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isLegalNameInvalid() || this.isTaxNumberInvalid()) return;

        this.formSubmitting.set(true);
        const body = {
            legalName: this.formLegalName(),
            alternativeName: this.formAlternativeName() || this.formLegalName(),
            taxNumber: this.formTaxNumber(),
            address: {
                street: this.formStreet(), city: this.formCity(),
                postalCode: this.formPostalCode(), country: this.formCountry()
            },
            representatives: []
        };

        this.organizationService.createOrganization({ body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating_organization'));
                    ctx.close(); this.loadOrganizations();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedOrganization();
        if (!selected) return;

        this.formSubmitting.set(true);
        const body: any = {
            legalName: this.formLegalName(),
            alternativeName: this.formAlternativeName(),
            taxNumber: this.formTaxNumber(),
            address: {
                street: this.formStreet(), city: this.formCity(),
                postalCode: this.formPostalCode(), country: this.formCountry()
            }
        };

        this.organizationService.updateOrganization({ id: selected.id, body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating_organization'));
                    ctx.close(); this.loadOrganizations();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => this.errorMessage.set(this.getErrorMessage(err))
            });
    }

    clearFilters(): void { this.filterName.set(''); this.filterTaxNumber.set(''); this.currentPage.set(1); }

    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedOrganization();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.organizationService.deleteOrganization(selected.id)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('organization_deleted_success').replace('{name}', selected.legalName);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadOrganizations();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting organization:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    onBack(): void { window.history.back(); }

    getAddress(org: Organization): string {
        if (!org.address) return '-';
        return `${org.address.city}, ${org.address.country}`;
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

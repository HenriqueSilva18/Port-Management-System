/**
 * Manage Staff Members Component
 * Main page for viewing and managing staff members
 * Using Spartan UI Components for modern styling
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
    lucideUsers
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { StaffService } from '@app/core/services/staff.service';
import { StaffMemberDto } from '../../api/models/staff-member-dto';

@Component({
    selector: 'app-manage-staff',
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
            lucideUsers
        })
    ],
    templateUrl: './manage-staff.component.html',
    styleUrls: ['./manage-staff.component.scss']
})
export class ManageStaffComponent implements OnInit {
    // Injections
    private staffService = inject(StaffService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    // State signals
    staffMembers = signal<StaffMemberDto[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filter state
    filterName = signal('');
    filterNumber = signal('');
    filterStatus = signal('');

    // Pagination state
    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    // Selected staff for edit
    selectedStaff = signal<StaffMemberDto | null>(null);

    // Form state
    formMecanographicNumber = signal('');
    formName = signal('');
    formEmail = signal('');
    formPhone = signal('');
    formStatus = signal('');

    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    mecanographicNumberTouched = signal(false);
    nameTouched = signal(false);
    emailTouched = signal(false);
    phoneTouched = signal(false);
    statusTouched = signal(false);

    // Computed validation
    isMecanographicNumberInvalid = computed(() => {
        return (this.mecanographicNumberTouched() || this.formSubmitted()) && !this.formMecanographicNumber().trim();
    });

    isNameInvalid = computed(() => {
        return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
    });

    isEmailInvalid = computed(() => {
        return (this.emailTouched() || this.formSubmitted()) && !this.formEmail().trim();
    });

    isPhoneInvalid = computed(() => {
        return (this.phoneTouched() || this.formSubmitted()) && !this.formPhone().trim();
    });

    isStatusInvalid = computed(() => {
        return (this.statusTouched() || this.formSubmitted()) && !this.formStatus().trim();
    });

    isCreateFormValid = computed(() => {
        return this.formMecanographicNumber().trim() &&
            this.formName().trim() &&
            this.formEmail().trim() &&
            this.formPhone().trim() &&
            this.formStatus().trim();
    });

    // Computed: filtered list
    filteredStaffMembers = computed(() => {
        let members = this.staffMembers();

        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) {
            members = members.filter(m =>
                m.name?.toLowerCase().includes(nameFilter)
            );
        }

        const numberFilter = this.filterNumber().toLowerCase();
        if (numberFilter) {
            members = members.filter(m =>
                m.mecanographicNumber?.toLowerCase().includes(numberFilter)
            );
        }

        const statusFilter = this.filterStatus().toLowerCase();
        if (statusFilter) {
            members = members.filter(m =>
                m.currentStatus?.toLowerCase().includes(statusFilter)
            );
        }

        return members.sort((a, b) => (a.mecanographicNumber || '').localeCompare(b.mecanographicNumber || ''));
    });

    // Computed: paginated list
    paginatedStaffMembers = computed(() => {
        const members = this.filteredStaffMembers();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        return members.slice(start, start + size);
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.filteredStaffMembers().length / this.pageSize());
    });

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.filteredStaffMembers().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadStaffMembers();
    }

    /**
     * Load staff members from backend
     */
    loadStaffMembers(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        this.staffService.getStaffMembers()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (members) => {
                    this.staffMembers.set(members);
                },
                error: (err) => {
                    console.error('Error loading staff members:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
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
        this.selectedStaff.set(null);
    }

    /**
     * Open edit dialog - populate form with selected staff data
     */
    openEditDialog(staff: StaffMemberDto): void {
        this.resetForm();
        this.selectedStaff.set(staff);
        this.formMecanographicNumber.set(staff.mecanographicNumber || '');
        this.formName.set(staff.name || '');
        this.formEmail.set(staff.email || '');
        this.formPhone.set(staff.phone || '');
        this.formStatus.set(staff.currentStatus || '');
    }

    /**
     * Reset form fields
     */
    private resetForm(): void {
        this.formMecanographicNumber.set('');
        this.formName.set('');
        this.formEmail.set('');
        this.formPhone.set('');
        this.formStatus.set('');
        this.formSubmitted.set(false);
        this.mecanographicNumberTouched.set(false);
        this.nameTouched.set(false);
        this.emailTouched.set(false);
        this.phoneTouched.set(false);
        this.statusTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new staff member
     */
    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (!this.isCreateFormValid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body = {
            mecanographicNumber: this.formMecanographicNumber(),
            name: this.formName(),
            email: this.formEmail(),
            phone: this.formPhone(),
            currentStatus: this.formStatus(),
            qualifications: []
        };

        this.staffService.createStaffMember({ body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_creating_staff'));
                    ctx.close();
                    this.loadStaffMembers();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating staff member:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Update staff member
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedStaff();
        if (!selected || !selected.mecanographicNumber) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body: any = {};
        if (this.formName()) body.name = this.formName();
        if (this.formEmail()) body.email = this.formEmail();
        if (this.formPhone()) body.phone = this.formPhone();
        if (this.formStatus()) body.currentStatus = this.formStatus();

        this.staffService.updateStaffMember({ mecanographicNumber: selected.mecanographicNumber, body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('success_updating_staff'));
                    ctx.close();
                    this.loadStaffMembers();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating staff member:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Clear filters
     */
    clearFilters(): void {
        this.filterName.set('');
        this.filterNumber.set('');
        this.filterStatus.set('');
        this.currentPage.set(1);
    }

    /**
     * Open delete confirmation dialog
     */
    openDeleteDialog(staff: StaffMemberDto): void {
        this.selectedStaff.set(staff);
    }

    /**
     * Delete staff member
     */
    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedStaff();
        if (!selected || !selected.mecanographicNumber) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.staffService.deleteStaffMember(selected.mecanographicNumber)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('staff_deleted_success').replace('{name}', selected.name || '');
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadStaffMembers();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting staff member:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
    }

    /**
     * Get status badge class
     */
    getStatusClass(status: string | null | undefined): string {
        if (!status) return 'bg-gray-100 text-gray-800';
        const s = status.toLowerCase();
        if (s === 'active' || s === 'ativo') return 'bg-green-100 text-green-800';
        if (s === 'inactive' || s === 'inativo') return 'bg-red-100 text-red-800';
        return 'bg-blue-100 text-blue-800';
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
        const error = err as { error?: { message?: string; Message?: string; Errors?: string[] }; message?: string };
        if (error.error?.Errors && Array.isArray(error.error.Errors) && error.error.Errors.length > 0) {
            return error.error.Errors[0];
        }
        if (error.error?.Message) {
            return error.error.Message;
        }
        if (error.error?.message) {
            return error.error.message;
        }
        if (error.message) {
            return error.message;
        }
        return 'An error occurred';
    }
}

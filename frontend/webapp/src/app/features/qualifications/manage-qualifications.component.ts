/**
 * Manage Qualifications Component
 * Main page for viewing and managing qualifications catalog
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
    lucideChevronRight
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { QualificationsService } from '@app/core/services/qualifications.service';

export interface Qualification {
    code: string;
    name: string;
    description?: string;
}

@Component({
    selector: 'app-manage-qualifications',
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
    templateUrl: './manage-qualifications.component.html',
    styleUrls: ['./manage-qualifications.component.scss']
})
export class ManageQualificationsComponent implements OnInit {
    // Injections
    private qualificationService = inject(QualificationsService);
    private authService = inject(AUTH_SERVICE_TOKEN);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // Check if user is admin
    isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

    // State signals
    qualifications = signal<Qualification[]>([]);
    loading = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Filter state
    filterName = signal('');
    filterCode = signal('');

    // Pagination state
    currentPage = signal(1);
    pageSize = signal(10);
    pageSizeOptions = [5, 10, 20, 50];

    // Selected qualification for edit/delete
    selectedQualification = signal<Qualification | null>(null);

    // Form state
    formCode = signal('');
    formName = signal('');
    formDescription = signal('');

    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    codeTouched = signal(false);
    nameTouched = signal(false);

    // Computed validation
    isCodeInvalid = computed(() => {
        return (this.codeTouched() || this.formSubmitted()) && !this.formCode().trim();
    });

    isNameInvalid = computed(() => {
        return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
    });

    // Computed: filtered list
    filteredQualifications = computed(() => {
        let quals = this.qualifications();

        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) {
            quals = quals.filter(q =>
                q.name.toLowerCase().includes(nameFilter)
            );
        }

        const codeFilter = this.filterCode().toLowerCase();
        if (codeFilter) {
            quals = quals.filter(q =>
                q.code.toLowerCase().includes(codeFilter)
            );
        }

        return quals.sort((a, b) => a.code.localeCompare(b.code));
    });

    // Computed: paginated list
    paginatedQualifications = computed(() => {
        const quals = this.filteredQualifications();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        return quals.slice(start, start + size);
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.filteredQualifications().length / this.pageSize());
    });

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.filteredQualifications().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadQualifications();
    }

    /**
     * Load qualifications from backend
     */
    loadQualifications(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        this.qualificationService.getQualifications()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (quals) => {
                    this.qualifications.set(quals);
                },
                error: (err) => {
                    console.error('Error loading qualifications:', err);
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
        this.selectedQualification.set(null);
    }

    /**
     * Open edit dialog - populate form with selected qualification data
     */
    openEditDialog(qualification: Qualification): void {
        this.resetForm();
        this.selectedQualification.set(qualification);
        this.formCode.set(qualification.code);
        this.formName.set(qualification.name);
        this.formDescription.set(qualification.description || '');
    }

    /**
     * Open delete confirmation dialog
     */
    openDeleteDialog(qualification: Qualification): void {
        this.selectedQualification.set(qualification);
    }

    /**
     * Reset form fields
     */
    private resetForm(): void {
        this.formCode.set('');
        this.formName.set('');
        this.formDescription.set('');
        this.formSubmitted.set(false);
        this.codeTouched.set(false);
        this.nameTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new qualification
     */
    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isCodeInvalid() || this.isNameInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body = {
            code: this.formCode(),
            name: this.formName(),
            description: this.formDescription() || undefined
        };

        this.qualificationService.createQualification({ body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (created) => {
                    this.successMessage.set(this.t.translate('qualification_created_success').replace('{name}', created.name));
                    ctx.close();
                    this.loadQualifications();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating qualification:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Update qualification
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedQualification();
        if (!selected) {
            return;
        }

        this.formSubmitted.set(true);
        if (this.isNameInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const body = {
            name: this.formName(),
            description: this.formDescription()
        };

        this.qualificationService.updateQualification({ code: selected.code, body })
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (updated) => {
                    this.successMessage.set(this.t.translate('qualification_updated_success').replace('{name}', updated.name));
                    ctx.close();
                    this.loadQualifications();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating qualification:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Clear filters
     */
    clearFilters(): void {
        this.filterName.set('');
        this.filterCode.set('');
        this.currentPage.set(1);
    }

    /**
     * Delete qualification
     */
    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedQualification();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.qualificationService.deleteQualification(selected.code)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('qualification_deleted_success').replace('{name}', selected.name);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadQualifications();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting qualification:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                    ctx.close();
                }
            });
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
            return error.error.message;
        }
        if (error.message) {
            return error.message;
        }
        return 'An error occurred';
    }
}

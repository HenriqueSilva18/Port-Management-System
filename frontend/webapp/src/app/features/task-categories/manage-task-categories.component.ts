/**
 * Manage Complementary Task Categories Component
 * Main page for viewing and managing task categories catalog
 * User Story 4.1.14 - Using Spartan UI Components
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
    lucideClock
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ComplementaryTaskCategoryService } from '@app/core/services/complementary-task-category.service';
import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryRequest,
    UpdateComplementaryTaskCategoryRequest
} from '@app/domain/models/complementary-task-category/complementary-task-category.model';

@Component({
    selector: 'app-manage-task-categories',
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
            lucideClock
        })
    ],
    templateUrl: './manage-task-categories.component.html',
    styleUrls: ['./manage-task-categories.component.scss']
})
export class ManageTaskCategoriesComponent implements OnInit {
    // Injections
    private categoryService = inject(ComplementaryTaskCategoryService);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State signals
    categories = signal<ComplementaryTaskCategory[]>([]);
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

    // Selected category for edit/delete
    selectedCategory = signal<ComplementaryTaskCategory | null>(null);

    // Form state
    formName = signal('');
    formDescription = signal('');
    formDefaultDuration = signal<number | null>(null);

    // Validation state
    formSubmitting = signal(false);
    formSubmitted = signal(false);
    nameTouched = signal(false);

    // Computed validation
    isNameInvalid = computed(() => {
        return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
    });

    // Computed: filtered list
    filteredCategories = computed(() => {
        let cats = this.categories();

        const nameFilter = this.filterName().toLowerCase();
        if (nameFilter) {
            cats = cats.filter(c =>
                c.name.toLowerCase().includes(nameFilter)
            );
        }

        const codeFilter = this.filterCode().toLowerCase();
        if (codeFilter) {
            cats = cats.filter(c =>
                c.code.toLowerCase().includes(codeFilter)
            );
        }

        return cats.sort((a, b) => a.code.localeCompare(b.code));
    });

    // Computed: paginated list
    paginatedCategories = computed(() => {
        const cats = this.filteredCategories();
        const page = this.currentPage();
        const size = this.pageSize();
        const start = (page - 1) * size;
        return cats.slice(start, start + size);
    });

    // Computed: total pages
    totalPages = computed(() => {
        return Math.ceil(this.filteredCategories().length / this.pageSize());
    });

    // Computed: page info for display
    pageInfo = computed(() => {
        const total = this.filteredCategories().length;
        const page = this.currentPage();
        const size = this.pageSize();
        const start = Math.min((page - 1) * size + 1, total);
        const end = Math.min(page * size, total);
        return { start, end, total };
    });

    ngOnInit(): void {
        this.loadCategories();
    }

    /**
     * Load categories from backend
     */
    loadCategories(): void {
        this.errorMessage.set(null);
        this.loading.set(true);

        this.categoryService.getCategories()
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (cats) => {
                    this.categories.set(cats);
                },
                error: (err) => {
                    console.error('Error loading categories:', err);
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
        this.selectedCategory.set(null);
    }

    /**
     * Open edit dialog - populate form with selected category data
     */
    openEditDialog(category: ComplementaryTaskCategory): void {
        this.resetForm();
        this.selectedCategory.set(category);
        this.formName.set(category.name);
        this.formDescription.set(category.description || '');
        this.formDefaultDuration.set(category.defaultDurationMinutes);
    }

    /**
     * Open delete confirmation dialog
     */
    openDeleteDialog(category: ComplementaryTaskCategory): void {
        this.selectedCategory.set(category);
    }

    /**
     * Reset form fields
     */
    private resetForm(): void {
        this.formName.set('');
        this.formDescription.set('');
        this.formDefaultDuration.set(null);
        this.formSubmitted.set(false);
        this.nameTouched.set(false);
        this.errorMessage.set(null);
        this.successMessage.set(null);
    }

    /**
     * Create new category
     */
    onCreate(ctx: { close: () => void }): void {
        this.formSubmitted.set(true);
        if (this.isNameInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        const request: CreateComplementaryTaskCategoryRequest = {
            name: this.formName(),
            description: this.formDescription() || undefined,
            defaultDurationMinutes: this.formDefaultDuration()
        };

        this.categoryService.createCategory(request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (created) => {
                    this.successMessage.set(this.t.translate('task_category_created_success').replace('{name}', created.name));
                    ctx.close();
                    this.loadCategories();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error creating category:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Update category
     */
    onUpdate(ctx: { close: () => void }): void {
        const selected = this.selectedCategory();
        if (!selected) {
            return;
        }

        this.formSubmitted.set(true);
        if (this.isNameInvalid()) {
            return;
        }

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        // Handle the duration: if empty/null/undefined/0, send 0 to indicate clearing
        const durationValue = this.formDefaultDuration();
        const durationToSend = (durationValue === null || durationValue === undefined || durationValue === 0 || isNaN(durationValue))
            ? 0
            : durationValue;

        const request: UpdateComplementaryTaskCategoryRequest = {
            name: this.formName(),
            description: this.formDescription(),
            defaultDurationMinutes: durationToSend
        };

        this.categoryService.updateCategory(selected.code, request)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: (updated) => {
                    this.successMessage.set(this.t.translate('task_category_updated_success').replace('{name}', updated.name));
                    ctx.close();
                    this.loadCategories();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error updating category:', err);
                    this.errorMessage.set(this.getErrorMessage(err));
                }
            });
    }

    /**
     * Delete category
     */
    onDelete(ctx: { close: () => void }): void {
        const selected = this.selectedCategory();
        if (!selected) return;

        this.formSubmitting.set(true);
        this.errorMessage.set(null);

        this.categoryService.deleteCategory(selected.code)
            .pipe(finalize(() => this.formSubmitting.set(false)))
            .subscribe({
                next: () => {
                    const message = this.t.translate('task_category_deleted_success').replace('{name}', selected.name);
                    this.successMessage.set(message);
                    ctx.close();
                    this.loadCategories();
                    setTimeout(() => this.successMessage.set(null), 5000);
                },
                error: (err) => {
                    console.error('Error deleting category:', err);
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
        this.filterCode.set('');
        this.currentPage.set(1);
    }

    /**
     * Format duration for display
     */
    formatDuration(minutes: number | null): string {
        if (!minutes) return '-';
        if (minutes < 60) return `${minutes}min`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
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

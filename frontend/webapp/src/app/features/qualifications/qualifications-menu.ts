/**
 * Manage Qualifications Component
 * Main page for viewing and managing qualifications catalog
 * Using Spartan UI Components (similar to docks/storage-areas/resources)
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, NavigationEnd } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { filter } from 'rxjs/operators';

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
	lucideAward
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { QualificationsService } from '../../core/services/qualifications.service';

interface Qualification {
	code: string;
	name: string;
}

@Component({
	selector: 'app-qualifications-menu',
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
			lucideAward
		})
	],
	templateUrl: './qualifications-menu.html',
	styleUrls: ['./qualifications-menu.scss']
})
export class QualificationsMenu implements OnInit {
	// Injections
	private qualificationsService = inject(QualificationsService);
	private router = inject(Router);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	// State signals
	qualifications = signal<Qualification[]>([]);
	loading = signal(false);
	errorMessage = signal<string | null>(null);
	successMessage = signal<string | null>(null);

	// Filter state
	filterCode = signal('');
	filterName = signal('');

	// Pagination state
	currentPage = signal(1);
	pageSize = signal(10);
	pageSizeOptions = [5, 10, 20, 50];

	// Selected qualification for edit
	selectedQualification = signal<Qualification | null>(null);

	// Form state for create
	formName = signal('');

	// Form state for edit
	editFormName = signal('');

	// Validation state
	formSubmitting = signal(false);
	formSubmitted = signal(false);
	nameTouched = signal(false);

	// Computed validation
	isNameInvalid = computed(() => {
		return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
	});

	isEditNameInvalid = computed(() => {
		return this.formSubmitted() && !this.editFormName().trim();
	});

	isFormValid = computed(() => {
		return this.formName().trim() !== '';
	});

	isEditFormValid = computed(() => {
		return this.editFormName().trim() !== '';
	});

	// Computed: filtered list
	filteredQualifications = computed(() => {
		let qualifications = this.qualifications();

		const codeFilter = this.filterCode().toLowerCase();
		if (codeFilter) {
			qualifications = qualifications.filter(q =>
				q.code?.toLowerCase().includes(codeFilter)
			);
		}

		const nameFilter = this.filterName().toLowerCase();
		if (nameFilter) {
			qualifications = qualifications.filter(q =>
				q.name?.toLowerCase().includes(nameFilter)
			);
		}

		return qualifications;
	});

	// Computed: paginated list
	paginatedQualifications = computed(() => {
		const qualifications = this.filteredQualifications();
		const page = this.currentPage();
		const size = this.pageSize();
		const start = (page - 1) * size;
		return qualifications.slice(start, start + size);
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

		this.qualificationsService.getQualifications().pipe(
			finalize(() => this.loading.set(false))
		).subscribe({
			next: (qualifications) => {
				this.qualifications.set(qualifications);
			},
			error: (err) => {
				console.error('Error loading qualifications:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	/**
	 * Pagination methods
	 */
	prevPage(): void {
		if (this.currentPage() > 1) {
			this.currentPage.update(p => p - 1);
		}
	}

	nextPage(): void {
		if (this.currentPage() < this.totalPages()) {
			this.currentPage.update(p => p + 1);
		}
	}

	goToPage(page: number): void {
		if (page >= 1 && page <= this.totalPages()) {
			this.currentPage.set(page);
		}
	}

	onPageSizeChange(newSize: string): void {
		this.pageSize.set(parseInt(newSize, 10));
		this.currentPage.set(1);
	}

	/**
	 * Clear filters
	 */
	clearFilters(): void {
		this.filterCode.set('');
		this.filterName.set('');
		this.currentPage.set(1);
	}

	/**
	 * Open create dialog
	 */
	openCreateDialog(): void {
		this.formName.set('');
		this.formSubmitting.set(false);
		this.formSubmitted.set(false);
		this.nameTouched.set(false);
		this.errorMessage.set(null);
		this.successMessage.set(null);
	}

	/**
	 * Open edit dialog
	 */
	openEditDialog(qualification: Qualification): void {
		this.selectedQualification.set(qualification);
		this.editFormName.set(qualification.name);
		this.formSubmitting.set(false);
		this.formSubmitted.set(false);
		this.errorMessage.set(null);
		this.successMessage.set(null);
	}

	/**
	 * Create new qualification
	 */
	onCreate(ctx: any): void {
		this.formSubmitted.set(true);

		if (!this.isFormValid()) {
			return;
		}

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const body = {
			name: this.formName().trim()
		};

		this.qualificationsService.createQualification({ body }).pipe(
			finalize(() => this.formSubmitting.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_creating_qualification'));
				this.loadQualifications();
				ctx.close();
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
	onUpdate(ctx: any): void {
		this.formSubmitted.set(true);

		if (!this.isEditFormValid()) {
			return;
		}

		const qualification = this.selectedQualification();
		if (!qualification) return;

		this.formSubmitting.set(true);
		this.errorMessage.set(null);

		const body = {
			name: this.editFormName().trim()
		};

		this.qualificationsService.updateQualification({ code: qualification.code, body }).pipe(
			finalize(() => this.formSubmitting.set(false))
		).subscribe({
			next: () => {
				this.successMessage.set(this.t.translate('success_updating_qualification'));
				this.loadQualifications();
				ctx.close();
			},
			error: (err) => {
				console.error('Error updating qualification:', err);
				this.errorMessage.set(this.getErrorMessage(err));
			}
		});
	}

	/**
	 * Navigate back
	 */
	onBack(): void {
		this.router.navigate(['/']);
	}

	/**
	 * Get error message from error object
	 */
	private getErrorMessage(err: any): string {
		if (err.error?.Errors && Array.isArray(err.error.Errors) && err.error.Errors.length > 0) {
			return err.error.Errors[0];
		} else if (err.error?.Message) {
			return err.error.Message;
		} else if (err.error && typeof err.error === 'string') {
			return err.error;
		} else if (err.message) {
			return err.message;
		}
		return this.t.translate('error_unknown');
	}
}

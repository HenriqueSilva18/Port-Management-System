/**
 * Manage Docks Component
 * Main page for viewing and managing docks catalog
 * Using Spartan UI Components (similar to incident-types)
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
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
  lucideTrash2,
  lucideRefreshCw,
  lucideArrowLeft,
  lucideX,
  lucideAlertTriangle,
  lucideChevronLeft,
  lucideChevronRight,
  lucideAnchor
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { CreateDockUseCase } from '@app/application/use-cases/dock/create-dock.use-case';
import { UpdateDockUseCase } from '@app/application/use-cases/dock/update-dock.use-case';
import { DeleteDockUseCase } from '@app/application/use-cases/dock/delete-dock.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';

@Component({
  selector: 'app-docks-menu',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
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
      lucideAnchor
    })
  ],
  templateUrl: './docks-menu.html',
  styleUrls: ['./docks-menu.scss']
})
export class DocksMenu implements OnInit {
  // Injections
  private listDocksUseCase = inject(ListDocksUseCase);
  private createDockUseCase = inject(CreateDockUseCase);
  private updateDockUseCase = inject(UpdateDockUseCase);
  private deleteDockUseCase = inject(DeleteDockUseCase);
  private listVesselTypesUseCase = inject(ListVesselTypesUseCase);
  private authService = inject(AUTH_SERVICE_TOKEN);
  private router = inject(Router);
  t = inject(TRANSLATION_SERVICE_TOKEN);

  // Check if user is admin
  isAdmin = computed(() => this.authService.internalRole() === 'ADMIN');

  // State signals
  docks = signal<Dock[]>([]);
  vesselTypesList = signal<VesselType[]>([]);
  loading = signal(false);
  loadingVesselTypes = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Filter state
  filterName = signal('');
  filterLocation = signal('');

  // Pagination state
  currentPage = signal(1);
  pageSize = signal(10);
  pageSizeOptions = [5, 10, 20, 50];

  // Selected dock for edit/delete
  selectedDock = signal<Dock | null>(null);

  // Form state
  formName = signal('');
  formLocation = signal('');
  formWidth = signal<number>(0);
  formHeight = signal<number>(0);
  formDepth = signal<number>(0);
  formAllowedVesselTypeNames = signal<string[]>([]);

  // Validation state
  formSubmitting = signal(false);
  formSubmitted = signal(false);
  nameTouched = signal(false);
  locationTouched = signal(false);
  widthTouched = signal(false);
  heightTouched = signal(false);
  depthTouched = signal(false);
  vesselTypesTouched = signal(false);

  // Route check for child routes
  isRootRoute = signal(this.checkIsRootRoute(this.router.url));

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.isRootRoute.set(this.checkIsRootRoute(event.urlAfterRedirects));
    });
  }

  private checkIsRootRoute(url: string): boolean {
    return url === '/docks' || url === '/docks/';
  }

  // Computed validation
  isNameInvalid = computed(() => {
    return (this.nameTouched() || this.formSubmitted()) && !this.formName().trim();
  });

  isLocationInvalid = computed(() => {
    return (this.locationTouched() || this.formSubmitted()) && !this.formLocation().trim();
  });

  isWidthInvalid = computed(() => {
    return (this.widthTouched() || this.formSubmitted()) && (this.formWidth() <= 0);
  });

  isHeightInvalid = computed(() => {
    return (this.heightTouched() || this.formSubmitted()) && (this.formHeight() <= 0);
  });

  isDepthInvalid = computed(() => {
    return (this.depthTouched() || this.formSubmitted()) && (this.formDepth() <= 0);
  });

  isVesselTypesInvalid = computed(() => {
    return (this.vesselTypesTouched() || this.formSubmitted()) && this.formAllowedVesselTypeNames().length === 0;
  });

  isFormValid = computed(() => {
    return this.formName().trim() !== '' &&
      this.formLocation().trim() !== '' &&
      this.formWidth() > 0 &&
      this.formHeight() > 0 &&
      this.formDepth() > 0 &&
      this.formAllowedVesselTypeNames().length > 0;
  });

  // Computed: filtered list
  filteredDocks = computed(() => {
    let docks = this.docks();

    const nameFilter = this.filterName().toLowerCase();
    if (nameFilter) {
      docks = docks.filter(d =>
        d.name.toLowerCase().includes(nameFilter) ||
        d.id.toLowerCase().includes(nameFilter)
      );
    }

    const locationFilter = this.filterLocation().toLowerCase();
    if (locationFilter) {
      docks = docks.filter(d =>
        d.location.toLowerCase().includes(locationFilter)
      );
    }

    return docks;
  });

  // Computed: paginated list
  paginatedDocks = computed(() => {
    const docks = this.filteredDocks();
    const page = this.currentPage();
    const size = this.pageSize();
    const start = (page - 1) * size;
    return docks.slice(start, start + size);
  });

  // Computed: total pages
  totalPages = computed(() => {
    return Math.ceil(this.filteredDocks().length / this.pageSize());
  });

  // Computed: page info for display
  pageInfo = computed(() => {
    const total = this.filteredDocks().length;
    const page = this.currentPage();
    const size = this.pageSize();
    const start = Math.min((page - 1) * size + 1, total);
    const end = Math.min(page * size, total);
    return { start, end, total };
  });

  ngOnInit(): void {
    this.loadDocks();
    this.loadVesselTypes();
  }

  /**
   * Load docks from backend
   */
  loadDocks(): void {
    this.errorMessage.set(null);
    this.loading.set(true);

    this.listDocksUseCase.execute()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (docks) => {
          this.docks.set(docks);
        },
        error: (err) => {
          console.error('Error loading docks:', err);
          this.errorMessage.set(this.getErrorMessage(err));
        }
      });
  }

  /**
   * Load vessel types for dropdowns
   */
  loadVesselTypes(): void {
    this.loadingVesselTypes.set(true);
    this.listVesselTypesUseCase.execute()
      .pipe(finalize(() => this.loadingVesselTypes.set(false)))
      .subscribe({
        next: (vesselTypes) => {
          this.vesselTypesList.set(vesselTypes);
        },
        error: (err) => {
          console.error('Error loading vessel types:', err);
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
    this.selectedDock.set(null);
  }

  /**
   * Open edit dialog - populate form with selected dock data
   */
  openEditDialog(dock: Dock): void {
    this.resetForm();
    this.selectedDock.set(dock);
    this.formName.set(dock.name);
    this.formLocation.set(dock.location);
    this.formWidth.set(dock.dimensions.width);
    this.formHeight.set(dock.dimensions.height);
    this.formDepth.set(dock.dimensions.depth);
    this.formAllowedVesselTypeNames.set(dock.allowedVesselTypes.map(vt => vt.name));
  }



  /**
   * Reset form fields
   */
  private resetForm(): void {
    this.formName.set('');
    this.formLocation.set('');
    this.formWidth.set(0);
    this.formHeight.set(0);
    this.formDepth.set(0);
    this.formAllowedVesselTypeNames.set([]);
    this.formSubmitted.set(false);
    this.nameTouched.set(false);
    this.locationTouched.set(false);
    this.widthTouched.set(false);
    this.heightTouched.set(false);
    this.depthTouched.set(false);
    this.vesselTypesTouched.set(false);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  /**
   * Create new dock
   */
  onCreate(ctx: { close: () => void }): void {
    this.formSubmitted.set(true);
    if (!this.isFormValid()) {
      return;
    }

    this.formSubmitting.set(true);
    this.errorMessage.set(null);

    const coordinates = new Coordinates(0, 0, 0);
    const dimensions = new Dimensions(this.formWidth(), this.formHeight(), this.formDepth());

    const selectedVesselTypes = this.vesselTypesList().filter(vt =>
      this.formAllowedVesselTypeNames().includes(vt.name)
    );

    this.createDockUseCase.execute({
      name: this.formName(),
      location: this.formLocation(),
      coordinates,
      dimensions,
      allowedVesselTypes: selectedVesselTypes
    })
      .pipe(finalize(() => this.formSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set(this.t.translate('success_creating_dock'));
          ctx.close();
          this.loadDocks();
          setTimeout(() => this.successMessage.set(null), 5000);
        },
        error: (err) => {
          console.error('Error creating dock:', err);
          this.errorMessage.set(this.getErrorMessage(err));
        }
      });
  }

  /**
   * Update dock
   */
  onUpdate(ctx: { close: () => void }): void {
    const selected = this.selectedDock();
    if (!selected) {
      return;
    }

    this.formSubmitted.set(true);
    if (!this.isFormValid()) {
      return;
    }

    this.formSubmitting.set(true);
    this.errorMessage.set(null);

    const coordinates = selected.coordinates || new Coordinates(0, 0, 0);
    const dimensions = new Dimensions(this.formWidth(), this.formHeight(), this.formDepth());

    const selectedVesselTypes = this.vesselTypesList().filter(vt =>
      this.formAllowedVesselTypeNames().includes(vt.name)
    );

    this.updateDockUseCase.execute({
      id: selected.id,
      name: this.formName(),
      location: this.formLocation(),
      coordinates,
      dimensions,
      allowedVesselTypes: selectedVesselTypes
    })
      .pipe(finalize(() => this.formSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set(this.t.translate('success_updating_dock'));
          ctx.close();
          this.loadDocks();
          setTimeout(() => this.successMessage.set(null), 5000);
        },
        error: (err) => {
          console.error('Error updating dock:', err);
          this.errorMessage.set(this.getErrorMessage(err));
        }
      });
  }

  /**
   * Delete dock (admin only)
   */
  onDelete(ctx: { close: () => void }): void {
    const selected = this.selectedDock();
    if (!selected) {
      return;
    }

    this.formSubmitting.set(true);
    this.errorMessage.set(null);

    this.deleteDockUseCase.execute(selected.id)
      .pipe(finalize(() => this.formSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set(this.t.translate('success_deleting_dock'));
          ctx.close();
          this.loadDocks();
          setTimeout(() => this.successMessage.set(null), 5000);
        },
        error: (err) => {
          console.error('Error deleting dock:', err);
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
    this.filterLocation.set('');
  }

  /**
   * Get vessel type names as comma-separated string
   */
  getVesselTypeNames(vesselTypes: VesselType[]): string {
    return vesselTypes.map(vt => vt.name).join(', ') || '-';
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
    const error = err as { error?: { message?: string } | string[] | string; message?: string };
    if (error.error) {
      if (Array.isArray(error.error)) {
        return error.error.join(', ');
      }
      if (typeof error.error === 'string') {
        return error.error;
      }
      if (error.error.message) {
        return error.error.message;
      }
    }
    if (error.message) {
      return error.message;
    }
    return 'An error occurred';
  }
}

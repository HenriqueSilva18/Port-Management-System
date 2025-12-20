import { Component, inject, signal } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Spartan UI Imports
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideSearch, lucideRefreshCw, lucideAlertTriangle } from '@ng-icons/lucide';

import { PlanningService } from '@app/core/services/planning.service';
import { VvnDto, AlgorithmType } from '@app/domain/models/operation-plan/operation-plan.model';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
    selector: 'app-operation-plans-missing',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ...HlmButtonImports,
        ...HlmIconImports
    ],
    providers: [
        provideIcons({ lucideArrowLeft, lucideSearch, lucideRefreshCw, lucideAlertTriangle })
    ],
    templateUrl: './operation-plans-missing.component.html',
    styleUrls: ['./operation-plans-missing.component.scss']
})
export class OperationPlansMissingComponent {
    private planningService = inject(PlanningService);
    private location = inject(Location);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    // State
    selectedDate = signal<string>(new Date().toISOString().split('T')[0]);
    missingVvns = signal<VvnDto[]>([]);
    loading = signal(false);
    regenerating = signal(false);
    errorMessage = signal<string | null>(null);
    successMessage = signal<string | null>(null);

    // Regeneration options
    selectedAlgorithm = signal<AlgorithmType>('automatic');
    showRegenerateConfirm = signal(false);

    /**
     * Navigate back
     */
    onBack(): void {
        this.location.back();
    }

    /**
     * Search for missing plans
     */
    onSearch(): void {
        this.errorMessage.set(null);
        this.successMessage.set(null);
        this.missingVvns.set([]);
        this.showRegenerateConfirm.set(false);
        this.loading.set(true);

        this.planningService.getMissingPlans(this.selectedDate())
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: (vvns) => {
                    this.missingVvns.set(vvns);
                },
                error: (err) => {
                    console.error('Error fetching missing plans:', err);
                    this.errorMessage.set(this.t.translate('error_loading_data'));
                }
            });
    }

    /**
     * Trigger regeneration flow
     */
    onRegenerateClick(): void {
        this.showRegenerateConfirm.set(true);
    }

    /**
     * Cancel regeneration
     */
    onCancelRegenerate(): void {
        this.showRegenerateConfirm.set(false);
    }

    /**
     * Confirm and execute regeneration
     */
    onConfirmRegenerate(): void {
        this.errorMessage.set(null);
        this.successMessage.set(null);
        this.regenerating.set(true);
        // Keep confirmation UI visible or disable it?

        this.planningService.regeneratePlans({
            targetDate: this.selectedDate(),
            algorithmType: this.selectedAlgorithm()
        })
            .pipe(finalize(() => {
                this.regenerating.set(false);
                this.showRegenerateConfirm.set(false);
            }))
            .subscribe({
                next: () => {
                    this.successMessage.set(this.t.translate('plans_regenerated_success'));
                    this.missingVvns.set([]); // Clear list as they are no longer missing
                },
                error: (err) => {
                    console.error('Error regenerating plans:', err);
                    const msg = err.error?.message || err.message || 'Error regenerating plans';
                    this.errorMessage.set(msg);
                }
            });
    }

    formatDate(date: string): string {
        return new Date(date).toLocaleString();
    }
}

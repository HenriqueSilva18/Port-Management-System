import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PrivacyPolicyService, CreatePolicyDTO } from '../../core/services/privacy-policy.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideSave, lucideAlertTriangle, lucideCheckCircle } from '@ng-icons/lucide';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
    selector: 'app-privacy-policy-admin',
    standalone: true,
    imports: [CommonModule, FormsModule, HlmButtonImports, HlmIconImports],
    providers: [
        provideIcons({ lucideArrowLeft, lucideSave, lucideAlertTriangle, lucideCheckCircle })
    ],
    template: `
    <div class="container mx-auto p-6 max-w-4xl space-y-6">
        <div class="flex items-center gap-4">
            <button hlmBtn variant="ghost" size="icon" (click)="goBack()">
                <ng-icon name="lucideArrowLeft" class="h-5 w-5"></ng-icon>
            </button>
            <h1 class="text-3xl font-bold tracking-tight">{{ t.translate('PRIVACY_POLICY.MANAGEMENT_TITLE') }}</h1>
        </div>

        <!-- Create New Version Card -->
        <div class="rounded-xl border bg-card text-card-foreground shadow">
            <div class="p-6 space-y-6">
                <div class="space-y-2">
                    <h2 class="text-xl font-semibold">{{ t.translate('PRIVACY_POLICY.CREATE_NEW_VERSION') }}</h2>
                    <p class="text-sm text-muted-foreground">{{ t.translate('PRIVACY_POLICY.CREATE_DESC') }}</p>
                </div>

                <div class="grid gap-4 md:grid-cols-2">
                    <div class="space-y-2">
                        <label class="text-sm font-medium leading-none">{{ t.translate('PRIVACY_POLICY.VERSION_LABEL') }}</label>
                        <input [(ngModel)]="policy.version" placeholder="e.g., 2.0" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    </div>
                    <div class="space-y-2">
                        <label class="text-sm font-medium leading-none">{{ t.translate('PRIVACY_POLICY.EFFECTIVE_DATE') }}</label>
                        <input type="datetime-local" [(ngModel)]="policy.effectiveDate" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    </div>
                </div>

                <div class="space-y-2">
                    <label class="text-sm font-medium leading-none">{{ t.translate('PRIVACY_POLICY.TITLE_LABEL') }}</label>
                    <input [(ngModel)]="policy.title" placeholder="Policy Title" class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                </div>

                <div class="space-y-2">
                    <label class="text-sm font-medium leading-none">{{ t.translate('PRIVACY_POLICY.CONTENT_LABEL') }}</label>
                    <textarea [(ngModel)]="policy.content" rows="10" class="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" placeholder="HTML Content supported..."></textarea>
                    <p class="text-xs text-muted-foreground">{{ t.translate('PRIVACY_POLICY.HTML_SUPPORTED') }}</p>
                </div>

                <!-- Messages -->
                <div *ngIf="errorMessage" class="rounded-md bg-destructive/15 p-3 text-sm text-destructive flex items-center gap-2">
                    <ng-icon name="lucideAlertTriangle" class="h-4 w-4"></ng-icon>
                    {{ errorMessage }}
                </div>
                <div *ngIf="successMessage" class="rounded-md bg-green-100 p-3 text-sm text-green-800 flex items-center gap-2">
                    <ng-icon name="lucideCheckCircle" class="h-4 w-4"></ng-icon>
                    {{ successMessage }}
                </div>

                <div class="flex justify-end">
                    <button hlmBtn (click)="onSubmit()" [disabled]="loading" class="gap-2">
                        <ng-icon name="lucideSave" class="h-4 w-4"></ng-icon>
                        {{ loading ? t.translate('saving') : t.translate('save') }}
                    </button>
                </div>
            </div>
        </div>

        <!-- History Table -->
        <div class="rounded-xl border bg-card text-card-foreground shadow mt-8">
            <div class="p-6">
                <h2 class="text-xl font-semibold mb-4">{{ t.translate('PRIVACY_POLICY.HISTORY_TITLE') }}</h2>
                <div class="relative w-full overflow-auto">
                    <table class="w-full text-sm caption-bottom">
                        <thead class="[&_tr]:border-b">
                            <tr class="border-b transition-colors hover:bg-muted/50">
                                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('PRIVACY_POLICY.VERSION_LABEL') }}</th>
                                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('PRIVACY_POLICY.TITLE_LABEL') }}</th>
                                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('DATA_RIGHTS.TABLE_STATUS') }}</th>
                                <th class="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{{ t.translate('PRIVACY_POLICY.EFFECTIVE_DATE') }}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr *ngFor="let p of policyHistory" class="border-b transition-colors hover:bg-muted/50">
                                <td class="p-4 align-middle">{{ p.version }}</td>
                                <td class="p-4 align-middle">{{ p.title }}</td>
                                <td class="p-4 align-middle">
                                    <span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                                          [class.bg-green-100]="p.isActive" [class.text-green-800]="p.isActive"
                                          [class.bg-gray-100]="!p.isActive" [class.text-gray-800]="!p.isActive">
                                        {{ p.isActive ? t.translate('active') : t.translate('inactive') }}
                                    </span>
                                </td>
                                <td class="p-4 align-middle">{{ p.effectiveDate | date:'medium' }}</td>
                            </tr>
                            <tr *ngIf="policyHistory.length === 0">
                                <td colspan="4" class="p-4 text-center text-muted-foreground">{{ t.translate('no_results_found') }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    `
})
export class PrivacyPolicyAdminComponent implements OnInit {
    private policyService = inject(PrivacyPolicyService);
    private router = inject(Router);
    t = inject(TRANSLATION_SERVICE_TOKEN);

    policy: CreatePolicyDTO = {
        version: '',
        title: '',
        content: '',
        effectiveDate: ''
    };

    successMessage: string | null = null;
    errorMessage: string | null = null;
    loading = false;

    policyHistory: any[] = [];

    constructor(
        // remove deprecated injections
    ) { }

    ngOnInit(): void {
        // Set default date to today
        const now = new Date();
        this.policy.effectiveDate = now.toISOString().slice(0, 16); // format for datetime-local
        this.loadHistory();
    }

    loadHistory(): void {
        this.policyService.getPolicyHistory().subscribe({
            next: (history) => {
                this.policyHistory = history;
            },
            error: (err) => console.error('Failed to load history', err)
        });
    }

    goBack(): void {
        this.router.navigate(['/admin']);
    }

    onSubmit(): void {
        if (!this.policy.version || !this.policy.title || !this.policy.content) {
            this.errorMessage = 'Please fill in all required fields.';
            return;
        }

        this.loading = true;
        this.errorMessage = null;
        this.successMessage = null;

        this.policyService.createPolicy(this.policy).subscribe({
            next: (createdPolicy) => {
                this.successMessage = `Policy version ${createdPolicy.version} created successfully!`;
                this.loading = false;
                // Reset form
                this.policy = {
                    version: '',
                    title: '',
                    content: '',
                    effectiveDate: new Date().toISOString().slice(0, 16)
                };
                this.loadHistory();
            },
            error: (err) => {
                console.error('Error creating policy', err);
                this.errorMessage = 'Failed to create policy. Please check the version number is unique.';
                this.loading = false;
            }
        });
    }
}

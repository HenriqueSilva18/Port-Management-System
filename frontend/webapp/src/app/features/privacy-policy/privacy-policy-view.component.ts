import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PrivacyPolicyService, PrivacyPolicy } from '../../core/services/privacy-policy.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideShield, lucideHistory, lucideCheckCircle, lucideAlertCircle, lucideArrowLeft } from '@ng-icons/lucide';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
    selector: 'app-privacy-policy-view',
    standalone: true,
    imports: [CommonModule, RouterLink, HlmButtonImports, HlmIconImports],
    providers: [
        provideIcons({ lucideCalendar, lucideShield, lucideHistory, lucideCheckCircle, lucideAlertCircle, lucideArrowLeft })
    ],
    templateUrl: './privacy-policy-view.component.html',
    styleUrls: ['./privacy-policy-view.component.scss']
})
export class PrivacyPolicyViewComponent implements OnInit {
    currentPolicy: PrivacyPolicy | null = null;
    policyHistory: PrivacyPolicy[] = [];
    selectedPolicy: PrivacyPolicy | null = null;
    loading = true;
    error: string | null = null;
    sanitizedContent: SafeHtml | null = null;

    t = inject(TRANSLATION_SERVICE_TOKEN);

    constructor(
        private policyService: PrivacyPolicyService,
        private sanitizer: DomSanitizer
    ) { }

    ngOnInit(): void {
        this.loadCurrentPolicy();
        this.loadHistory();
    }

    loadCurrentPolicy(): void {
        this.loading = true;
        this.policyService.getCurrentPolicy().subscribe({
            next: (policy) => {
                this.currentPolicy = policy;
                this.selectPolicy(policy);
                this.loading = false;
            },
            error: (err) => {
                if (err.status === 404) {
                    this.error = 'No active privacy policy found.';
                } else {
                    console.error('Failed to load policy', err);
                    this.error = 'Could not load the privacy policy. Please try again later.';
                }
                this.loading = false;
            }
        });
    }

    loadHistory(): void {
        this.policyService.getPolicyHistory().subscribe({
            next: (history) => {
                this.policyHistory = history;
            },
            error: (err) => console.error('Failed to load history', err)
        });
    }

    selectPolicy(policy: PrivacyPolicy): void {
        this.selectedPolicy = policy;
        this.sanitizedContent = this.sanitizer.bypassSecurityTrustHtml(policy.content);
    }

    isCurrent(policy: PrivacyPolicy): boolean {
        return this.currentPolicy?.id === policy.id;
    }
}

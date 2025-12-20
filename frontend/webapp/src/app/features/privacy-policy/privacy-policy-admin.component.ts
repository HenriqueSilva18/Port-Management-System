import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PrivacyPolicyService, CreatePolicyDTO } from '../../core/services/privacy-policy.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideSave, lucideAlertTriangle, lucideCheckCircle } from '@ng-icons/lucide';

@Component({
    selector: 'app-privacy-policy-admin',
    standalone: true,
    imports: [CommonModule, FormsModule, HlmButtonImports, HlmIconImports],
    providers: [
        provideIcons({ lucideArrowLeft, lucideSave, lucideAlertTriangle, lucideCheckCircle })
    ],
    templateUrl: './privacy-policy-admin.component.html',
    styleUrls: ['./privacy-policy-admin.component.scss']
})
export class PrivacyPolicyAdminComponent implements OnInit {
    policy: CreatePolicyDTO = {
        version: '',
        title: '',
        content: '',
        effectiveDate: ''
    };

    successMessage: string | null = null;
    errorMessage: string | null = null;
    loading = false;

    constructor(
        private policyService: PrivacyPolicyService,
        private router: Router
    ) { }

    ngOnInit(): void {
        // Set default date to today
        const now = new Date();
        this.policy.effectiveDate = now.toISOString().slice(0, 16); // format for datetime-local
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
            },
            error: (err) => {
                console.error('Error creating policy', err);
                this.errorMessage = 'Failed to create policy. Please check the version number is unique.';
                this.loading = false;
            }
        });
    }
}

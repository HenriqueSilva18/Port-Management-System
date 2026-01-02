import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { PrivacyPolicyService, PrivacyPolicy } from '../../core/services/privacy-policy.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-policy-acceptance-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule, HlmButtonImports],
  template: `
    <div class="flex flex-col h-full max-h-[90vh] w-full max-w-3xl p-6 gap-6">
      <div class="flex flex-col space-y-1.5 text-left">
        <h3 class="text-lg font-semibold leading-none tracking-tight">Privacy Policy Update (v{{ policy.version }})</h3>
        <p class="text-sm text-muted-foreground">Please review and accept our updated Privacy Policy to continue using the application.</p>
      </div>

      <div class="overflow-y-auto flex-1 min-h-[300px] border rounded-md p-4 bg-muted/30">
        <div class="prose prose-sm max-w-none" [innerHTML]="sanitizedContent"></div>
      </div>

      <div class="flex justify-end pt-2">
        <button hlmBtn [disabled]="submitting" (click)="accept()">
          {{ submitting ? 'Accepting...' : 'I Accept the Privacy Policy' }}
        </button>
      </div>
    </div>
  `
})
export class PolicyAcceptanceModalComponent implements OnInit {
  sanitizedContent: SafeHtml;
  submitting = false;

  constructor(
    public dialogRef: MatDialogRef<PolicyAcceptanceModalComponent>,
    @Inject(MAT_DIALOG_DATA) public policy: PrivacyPolicy,
    private policyService: PrivacyPolicyService,
    private sanitizer: DomSanitizer
  ) {
    this.sanitizedContent = this.sanitizer.bypassSecurityTrustHtml(policy.content);
  }

  ngOnInit(): void { }

  accept(): void {
    this.submitting = true;
    this.policyService.acceptPolicy(this.policy.id).subscribe({
      next: () => {
        this.dialogRef.close(true);
      },
      error: (err) => {
        console.error('Failed to accept policy', err);
        this.submitting = false;
        alert('Failed to process acceptance. Please try again.');
      }
    });
  }
}

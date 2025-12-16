import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { PrivacyPolicyService, PrivacyPolicy } from '../../core/services/privacy-policy.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';

@Component({
  selector: 'app-policy-acceptance-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule, HlmButtonImports, HlmDialogImports],
  template: `
    <div class="flex flex-col h-full max-h-[90vh]">
      <hlm-dialog-header class="p-6 pb-2">
        <h3 hlmDialogTitle>Privacy Policy Update (v{{ policy.version }})</h3>
        <p hlmDialogDescription>Please review and accept our updated Privacy Policy to continue using the application.</p>
      </hlm-dialog-header>

      <div class="p-6 py-4 overflow-y-auto flex-1">
        <div class="prose prose-sm max-w-none border rounded-md p-4 bg-muted/30" [innerHTML]="sanitizedContent"></div>
      </div>

      <hlm-dialog-footer class="p-6 pt-2">
        <button hlmBtn [disabled]="submitting" (click)="accept()">
          {{ submitting ? 'Accepting...' : 'I Accept the Privacy Policy' }}
        </button>
      </hlm-dialog-footer>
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

import { Component, OnInit } from '@angular/core';
import { Header } from './header/header';
import { Sidebar } from './sidebar/sidebar';
import { RouterOutlet } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../core/auth.service';
import { PrivacyPolicyService } from '../core/services/privacy-policy.service';
import { PolicyAcceptanceModalComponent } from '../features/privacy-policy/policy-acceptance-modal.component';
import { MatSidenavModule } from '@angular/material/sidenav';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, Header, Sidebar, MatSidenavModule],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout implements OnInit {
  constructor(
    private authService: AuthService,
    private policyService: PrivacyPolicyService,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    if (this.authService.isAuthenticated()) {
      this.checkPolicyAcceptance();
    }
  }

  private checkPolicyAcceptance() {
    this.policyService.getAcceptanceStatus().subscribe({
      next: (status) => {
        if (status.needsAcceptance && status.currentPolicy) {
          this.openAcceptanceModal(status.currentPolicy);
        }
      },
      error: (err) => console.error('Error checking policy acceptance', err)
    });
  }

  private openAcceptanceModal(policy: any) {
    const dialogRef = this.dialog.open(PolicyAcceptanceModalComponent, {
      width: '800px',
      disableClose: true,
      data: policy
    });
  }
}

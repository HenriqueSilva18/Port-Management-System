import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { OAuthService } from 'angular-oauth2-oidc';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-complete-activation',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="activate-container">
      <div class="activate-card">
        <div class="activate-header">
          <h1>Completing Activation</h1>
        </div>
        <div class="activate-content">
          <div *ngIf="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Activating your account...</p>
          </div>
          <div *ngIf="success && !loading" class="success-state">
            <div class="success-icon">[OK]</div>
            <h2>Account Activated!</h2>
            <p>Your account has been successfully activated.</p>
          </div>
          <div *ngIf="error && !loading" class="error-state">
            <div class="error-icon">✕</div>
            <h2>Activation Failed</h2>
            <p class="error-message">{{ error }}</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .activate-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 80vh;
      padding: 20px;
    }
    .activate-card {
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
      max-width: 500px;
      width: 100%;
    }
    .activate-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
      border-radius: 12px 12px 0 0;
    }
    .activate-content {
      padding: 40px;
      text-align: center;
    }
    .spinner {
      width: 50px;
      height: 50px;
      border: 4px solid #f3f3f3;
      border-top: 4px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .success-icon, .error-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      margin: 0 auto 20px;
    }
    .success-icon {
      background: #4caf50;
      color: white;
    }
    .error-icon {
      background: #f44336;
      color: white;
    }
    .error-message {
      color: #666;
      padding: 15px;
      background: #ffebee;
      border-radius: 8px;
      border-left: 4px solid #f44336;
    }
  `]
})
export class CompleteActivationComponent implements OnInit {
  loading = true;
  error: string | null = null;
  success = false;

  private router = inject(Router);
  private http = inject(HttpClient);
  private oauthService = inject(OAuthService);

  async ngOnInit() {
    const token = sessionStorage.getItem('activationToken');

    if (!token) {
      this.error = 'No activation token found. Please use the activation link from your email.';
      this.loading = false;
      return;
    }

    await this.activateAccount(token);
  }

  private async activateAccount(token: string) {
    try {
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${this.oauthService.getAccessToken()}`
      });

      await firstValueFrom(this.http.post<any>(
        `${environment.apiBaseUrl}/users/activate-with-token`,
        { token },
        { headers }
      ));

      // Clear token
      sessionStorage.removeItem('activationToken');

      this.success = true;
      this.loading = false;

      // Redirect to home after 3 seconds
      setTimeout(() => {
        this.router.navigate(['/']);
      }, 3000);

    } catch (err: any) {
      this.loading = false;
      sessionStorage.removeItem('activationToken');
      
      if (err.status === 400) {
        this.error = err.error?.errors?.[0] || 'Invalid or expired activation token.';
      } else if (err.status === 403) {
        this.error = err.error?.errors?.[0] || 'The authenticated user does not match the activation link.';
      } else {
        this.error = 'An error occurred during activation.';
      }
    }
  }
}

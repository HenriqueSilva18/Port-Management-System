import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activate.component.html',
  styleUrls: ['./activate.component.scss']
})
export class ActivateComponent implements OnInit {
  loading = true;
  error: string | null = null;
  success = false;
  info: string | null = null;
  token: string | null = null;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);

  async ngOnInit() {
    // Get token from URL or session storage
    this.token = this.route.snapshot.queryParamMap.get('token') || sessionStorage.getItem('activationToken');

    if (!this.token) {
      this.error = 'Invalid activation link. No token provided.';
      this.loading = false;
      return;
    }

    // Store token in session storage
    if (this.route.snapshot.queryParamMap.get('token')) {
      sessionStorage.setItem('activationToken', this.token);
    }

    // First, validate the token (no auth required)
    const isValid = await this.validateToken();
    
    if (!isValid) {
      this.loading = false;
      return; // Error already set
    }

    // Token is valid, show success message and redirect
    this.loading = false;
    this.success = true;
    this.info = 'Token validated successfully! Redirecting to sign in...';
    
    setTimeout(() => {
      // Redirect to authenticated route which will trigger login
      this.router.navigate(['/complete-activation']);
    }, 2000);
  }

  private async validateToken(): Promise<boolean> {
    try {
      const response = await firstValueFrom(this.http.post<any>(
        `${environment.apiBaseUrl}/users/validate-activation-token`,
        { token: this.token }
      ));

      if (!response.valid) {
        // Handle specific error cases
        if (response.errors && response.errors.length > 0) {
          this.error = response.errors.join('. ');
        } else {
          this.error = response.error || 'Invalid or expired activation token.';
        }
        return false;
      }

      return true;
    } catch (err: any) {
      // Handle HTTP errors with detailed messages
      if (err.status === 400 && err.error) {
        if (err.error.errors && err.error.errors.length > 0) {
          this.error = err.error.errors.join('. ');
        } else {
          this.error = err.error.error || 'Invalid or expired activation token.';
        }
      } else if (err.status === 500) {
        this.error = 'Server error occurred. Please try again later or contact support.';
      } else {
        this.error = 'Network error occurred. Please check your connection and try again.';
      }
      return false;
    }
  }

  goHome() {
    this.router.navigate(['/']);
  }
}

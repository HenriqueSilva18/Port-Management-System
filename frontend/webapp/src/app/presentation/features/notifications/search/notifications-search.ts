import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

// Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';

// Core Services
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from '../../../../core/auth.service';

// Application Layer
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';

// Domain Models
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';

// Domain Errors
import { DomainError } from '@app/domain/errors/domain.error';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { BusinessRuleViolationError } from '@app/domain/errors/business-rule-violation.error';

@Component({
  selector: 'app-notifications-search',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatChipsModule
  ],
  templateUrl: './notifications-search.html',
  styleUrls: ['./notifications-search.scss']
})
export class NotificationsSearch implements OnInit {
  // --- Injections ---
  private fb = inject(FormBuilder);
  t = inject(TRANSLATION_SERVICE_TOKEN);
  auth = inject(AuthService);
  private listNotificationsUseCase = inject(ListNotificationsUseCase);

  // --- State Signals ---
  notifications = signal<Notification[]>([]);
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  // --- Form ---
  searchForm: FormGroup;

  // --- Table Configuration ---
  displayedColumns: string[] = ['id', 'vesselIMO', 'expectedArrival', 'expectedDeparture', 'cargoType', 'cargoVolume', 'status'];

  // --- Enums for Template ---
  notificationStatuses = [
    NotificationStatus.Pending,
    NotificationStatus.Approved,
    NotificationStatus.Rejected
  ];

  constructor() {
    this.searchForm = this.fb.group({
      status: [null]
    });
  }

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.errorMessage.set(null);
    this.loading.set(true);

    const filters = this.searchForm.value.status 
      ? { status: this.searchForm.value.status }
      : {};

    this.listNotificationsUseCase.execute(filters).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
      },
      error: (err) => {
        this.errorMessage.set(this.getErrorMessage(err));
        this.notifications.set([]);
      }
    });
  }

  onSearch(): void {
    this.loadNotifications();
  }

  onClear(): void {
    this.searchForm.reset();
    this.loadNotifications();
  }

  getStatusClass(status: NotificationStatus): string {
    switch (status) {
      case NotificationStatus.Pending:
        return 'status-pending';
      case NotificationStatus.Approved:
        return 'status-approved';
      case NotificationStatus.Rejected:
        return 'status-rejected';
      default:
        return '';
    }
  }

  private getErrorMessage(err: any): string {
    // Handle domain errors with user-friendly messages
    if (err instanceof ValidationError) {
      return `${this.t.translate('validation_error')}: ${err.message}`;
    }
    if (err instanceof NotFoundError) {
      return `${this.t.translate('not_found_error')}: ${err.message}`;
    }
    if (err instanceof BusinessRuleViolationError) {
      return `${this.t.translate('business_rule_error')}: ${err.message}`;
    }
    if (err instanceof DomainError) {
      return err.message;
    }
    
    // Fallback for non-domain errors
    if (err.message) {
      return err.message;
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    return this.t.translate('notification_search_error');
  }
}

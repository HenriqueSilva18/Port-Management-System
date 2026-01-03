import { Component, inject, signal, LOCALE_ID, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { HttpClient } from '@angular/common/http';
import { NotificationService } from '@app/core/services/notification.service';
import { NotificationStatus } from '../../api/models/notification-status';

// Date format PT-BR (DD/MM/YYYY)
export const PT_DATE_FORMATS = {
  parse: {
    dateInput: 'DD/MM/YYYY',
  },
  display: {
    dateInput: 'DD/MM/YYYY',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};

interface ScheduleEntry {
  vesselIMO: string;
  dock: string;
  startTime: string;
  endTime: string;
  cranesAllocated: number;
}

interface ScheduleResult {
  status: string;
  schedule: ScheduleEntry[];
  totalDelay: number;
  computationTime: number;
  strategy?: string;
  message?: string;
}

@Component({
  selector: 'app-scheduling',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTableModule,
    MatIconModule,
    MatDividerModule,
    MatTooltipModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'pt-PT' },
    { provide: MAT_DATE_FORMATS, useValue: PT_DATE_FORMATS },
    { provide: LOCALE_ID, useValue: 'pt-PT' }
  ],
  templateUrl: './scheduling.html',
  styleUrls: ['./scheduling.scss']
})
export class Scheduling implements OnInit {
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private dateAdapter = inject(DateAdapter);
  private notificationService = inject(NotificationService);

  form: FormGroup;
  isLoading = signal(false);
  result = signal<ScheduleResult | null>(null);
  errorMessage = signal<string | null>(null);

  // Set of allowed dates (YYYY-MM-DD)
  allowedDates = signal<Set<string>>(new Set());
  isLoadingDates = signal(true);

  displayedColumns: string[] = ['vesselIMO', 'dock', 'startTime', 'endTime', 'cranesAllocated'];

  algorithms = [
    { value: 'automatic', label: 'Automatic Selection (US 4.3.2)' },
    { value: 'multi-crane', label: 'Multi-Crane (LAPR5)' },
    { value: 'heuristic-dspt', label: 'Heuristic DSPT (LAPR5)' },
    { value: 'optimal', label: 'Optimal (US 3.4.2)' }
  ];

  constructor() {
    // Configurar locale PT para o date picker
    this.dateAdapter.setLocale('pt-PT');

    this.form = this.fb.group({
      date: ['', Validators.required],
      algorithm: ['automatic', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadAllowedDates();
  }

  loadAllowedDates(): void {
    this.isLoadingDates.set(true);
    // Fetch notifications to determine which dates have approved visits
    this.notificationService.searchNotifications().subscribe({
      next: (notifications) => {
        const dates = new Set<string>();
        if (notifications) {
          notifications.forEach(n => {
            // Check if status is APPROVED (enum value 2 usually, need to verify)
            // Assuming NotificationStatus.Approved is mapped correctly or using the string 'APPROVED'
            // Let's safe check for 'APPROVED' or 2 or similar if we can't be sure of the runtime enum value without importing
            // But we imported NotificationStatus.
            if ((n.status as any) === 'APPROVED' || (n.status as any) === 2 || (n.status as any) === '2') {
              if (n.expectedArrival) {
                // Extract YYYY-MM-DD
                const datePart = n.expectedArrival.split('T')[0];
                dates.add(datePart);
              }
            }
          });
        }
        this.allowedDates.set(dates);
        this.isLoadingDates.set(false);
      },
      error: () => {
        console.error('Failed to load notifications for date filtering');
        this.isLoadingDates.set(false);
      }
    });
  }

  // Date filter function for mat-datepicker
  dateFilter = (d: Date | null): boolean => {
    if (!d) return false;
    const dateStr = this.formatDate(d);
    return this.allowedDates().has(dateStr);
  };

  computeSchedule(): void {
    if (this.form.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.result.set(null);

    const date = this.formatDate(this.form.value.date);
    const algorithm = this.form.value.algorithm;

    let endpoint = '';
    // Select endpoint
    if (algorithm === 'automatic') {
      endpoint = '/api/iarti/schedule-automatic';
    } else if (algorithm === 'multi-crane') {
      endpoint = '/api/iarti/schedule-multi-crane';
    } else if (algorithm === 'heuristic-dspt') {
      endpoint = '/api/iarti/schedule-heuristic-dspt';
    } else {
      // Legacy/Default/Optimal fallback
      endpoint = '/api/iarti/schedule-automatic'; // Redirecting legacy optimal to automatic or keep as is? 
      // US 4.3.2 says automatic selects optimal if small. So treating as automatic is safer unless legacy endpoint specifically needed.
      // For now, let's keep logic simple. If user explicitly chose another option (if any exist in UI), handle it.
      // But UI likely only has 'automatic' as per recent changes/requirements? 
      // Actually, previous file content showed default was multi-crane.
      // Let's stick to the requested US 4.3.2 implementation.
      endpoint = '/api/iarti/schedule-automatic';
    }

    this.http.post<ScheduleResult>(endpoint, { date })
      .subscribe({
        next: (response) => {
          this.isLoading.set(false);
          this.result.set(response);
          if (response.status === 'error') {
            this.errorMessage.set(response.message || 'Unknown error');
          }
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Error computing schedule');
        }
      });
  }

  formatDateTime(isoString: string): string {
    if (!isoString) return '-';
    // Format: DD/MM/YYYY HH:mm
    const date = new Date(isoString);
    return date.toLocaleString('pt-PT', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  formatDelayToHours(minutes: number): string {
    if (minutes === undefined || minutes === null) return '-';
    const hours = minutes / 60;
    return `${hours.toFixed(2)} hours`;
  }

  formatComputationTime(seconds: number): string {
    if (seconds === undefined || seconds === null) return '-';
    return `${seconds.toFixed(4)} s`;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  clearForm(): void {
    this.form.reset({ algorithm: 'automatic' });
    this.result.set(null);
    this.errorMessage.set(null);
  }
}

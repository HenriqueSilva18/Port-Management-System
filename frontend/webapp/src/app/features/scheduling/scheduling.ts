import { Component, inject, signal, LOCALE_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { HttpClient } from '@angular/common/http';

// Formato de data PT-BR (DD/MM/YYYY)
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

import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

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
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'pt-PT' },
    { provide: MAT_DATE_FORMATS, useValue: PT_DATE_FORMATS },
    { provide: LOCALE_ID, useValue: 'pt-PT' }
  ],
  templateUrl: './scheduling.html',
  styleUrls: ['./scheduling.scss']
})
export class Scheduling {
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private dateAdapter = inject(DateAdapter);

  form: FormGroup;
  isLoading = signal(false);
  result = signal<any>(null);
  errorMessage = signal<string | null>(null);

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

  computeSchedule(): void {
    if (this.form.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.result.set(null);

    const date = this.formatDate(this.form.value.date);
    const algorithm = this.form.value.algorithm;
    const payload = { date };

    let endpoint = '/api/iarti/schedule-multi-crane';
    if (algorithm === 'optimal') {
      endpoint = '/api/iarti/schedule-optimal';
    } else if (algorithm === 'heuristic') {
      endpoint = '/api/iarti/schedule';
    } else if (algorithm === 'heuristic-dspt') {
      endpoint = '/api/iarti/schedule-heuristic-dspt';
    } else if (algorithm === 'automatic') {
      endpoint = '/api/iarti/schedule-automatic';
    }

    this.http.post(endpoint, payload)
      .subscribe({
        next: (response) => {
          this.isLoading.set(false);
          this.result.set(response);
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Error computing schedule');
        }
      });
  }

  formatDateTime(minutes: number): string {
    if (minutes === undefined || minutes === null) return '-';

    const selectedDate = this.form.value.date;
    if (!selectedDate) return '-';

    // Create a new date object from the selected date
    const date = new Date(selectedDate);
    // Add minutes
    date.setMinutes(date.getMinutes() + minutes);

    // Format: DD/MM/YYYY HH:mm
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');

    return `${day}/${month}/${year} ${h}:${m}`;
  }

  formatDelayToHours(minutes: number): string {
    if (minutes === undefined || minutes === null) return '-';
    const hours = minutes / 60;
    return `${hours.toFixed(2)} hours`;
  }

  formatComputationTime(seconds: number): string {
    if (seconds === undefined || seconds === null) return '-';
    if (seconds === 0) return '0 seconds';
    // Show up to 6 decimal places, but remove trailing zeros if it's just a round number
    return `${seconds.toFixed(6).replace(/\.?0+$/, '')} seconds`;
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  clearForm(): void {
    this.form.reset({ algorithm: 'multi-crane' });
    this.result.set(null);
    this.errorMessage.set(null);
  }
}

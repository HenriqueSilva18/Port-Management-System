import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { BrnSelectImports } from '@spartan-ng/brain/select';

import { provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucidePlay,
  lucideEraser,
  lucideRefreshCw,
  lucideShip,
  lucideAnchor,
  lucideClock,
  lucideBox,
  lucideCpu,
  lucideX
} from '@ng-icons/lucide';

import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

@Component({
  selector: 'app-scheduling',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ...HlmButtonImports,
    ...HlmTableImports,
    ...HlmIconImports,
    ...HlmSelectImports,
    ...BrnSelectImports
  ],
  providers: [
    provideIcons({
      lucideCalendar,
      lucidePlay,
      lucideEraser,
      lucideRefreshCw,
      lucideShip,
      lucideAnchor,
      lucideClock,
      lucideBox,
      lucideCpu,
      lucideX
    })
  ],
  templateUrl: './scheduling.html',
  styleUrls: ['./scheduling.scss']
})
export class Scheduling {
  t = inject(TRANSLATION_SERVICE_TOKEN);
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);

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
    this.form = this.fb.group({
      date: ['', Validators.required],
      algorithm: ['automatic', Validators.required]
    });
  }

  computeSchedule(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.result.set(null);

    const dateVal = this.form.value.date;
    const algorithm = this.form.value.algorithm;
    const payload = { date: dateVal };

    let endpoint = '/api/iarti/schedule-multi-crane';
    if (algorithm === 'optimal') {
      endpoint = '/api/iarti/schedule-optimal';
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

    // Create a new date object from the selected date string (YYYY-MM-DD)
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

  clearForm(): void {
    this.form.reset({ algorithm: 'multi-crane', date: '' });
    this.result.set(null);
    this.errorMessage.set(null);
  }
}

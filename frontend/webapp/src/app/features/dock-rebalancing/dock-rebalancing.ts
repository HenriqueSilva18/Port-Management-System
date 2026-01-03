import { Component, inject, signal, LOCALE_ID, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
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

interface VesselAllocation {
    vesselIMO: string;
    assignedDock: string;
    hoursArrival: string;
    expectedDeparture: string;
    containersLoad: number;
    containersUnload: number;
}

interface RebalanceResult {
    status: string;
    date: string;
    originalAllocation: VesselAllocation[];
    proposedAllocation: VesselAllocation[];
    originalDelayMinutes: number;
    proposedDelayMinutes: number;
    improvementPercent: number;
    vesselCount: number;
    officerId: string;
    timestamp: string;
}

@Component({
    selector: 'app-dock-rebalancing',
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
    templateUrl: './dock-rebalancing.html',
    styleUrls: ['./dock-rebalancing.scss']
})
export class DockRebalancing implements OnInit {
    t = inject(TRANSLATION_SERVICE_TOKEN);
    private fb = inject(FormBuilder);
    private http = inject(HttpClient);
    private dateAdapter = inject(DateAdapter);
    private notificationService = inject(NotificationService);

    form: FormGroup;
    isLoading = signal(false);
    result = signal<RebalanceResult | null>(null);
    errorMessage = signal<string | null>(null);
    isApplying = signal(false);
    applySuccess = signal(false);

    // Set of allowed dates (YYYY-MM-DD)
    allowedDates = signal<Set<string>>(new Set());
    isLoadingDates = signal(true);

    displayedColumns: string[] = ['vesselIMO', 'originalDock', 'proposedDock', 'status'];

    constructor() {
        this.dateAdapter.setLocale('pt-PT');

        this.form = this.fb.group({
            date: ['', Validators.required]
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
                        // Check if status is APPROVED (enum value 2 usually, safe check string/number)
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

    computeRebalancing(): void {
        if (this.form.invalid) {
            return;
        }

        this.isLoading.set(true);
        this.errorMessage.set(null);
        this.result.set(null);
        this.applySuccess.set(false);

        const date = this.formatDate(this.form.value.date);

        this.http.post<RebalanceResult>('/api/iarti/dock-rebalance', { date })
            .subscribe({
                next: (response) => {
                    this.isLoading.set(false);
                    this.result.set(response);
                },
                error: (error) => {
                    this.isLoading.set(false);
                    this.errorMessage.set(error.error?.message || 'Error computing rebalancing');
                }
            });
    }

    applyRebalancing(): void {
        const result = this.result();
        if (!result) return;

        this.isApplying.set(true);

        // Apply changes to the backend via Notification update API
        const updates = result.proposedAllocation.map(proposal => {
            const original = result.originalAllocation.find(o => o.vesselIMO === proposal.vesselIMO);
            if (original && original.assignedDock !== proposal.assignedDock) {
                // This would call the backend API to update the notification
                // For now, we just log it
                return { vesselIMO: proposal.vesselIMO, newDock: proposal.assignedDock };
            }
            return null;
        }).filter(u => u !== null);

        // Simulating the apply process
        setTimeout(() => {
            this.isApplying.set(false);
            this.applySuccess.set(true);
            console.log('Applied rebalancing:', updates);
        }, 1000);
    }

    getComparisonData(): any[] {
        const result = this.result();
        if (!result) return [];

        return result.originalAllocation.map(original => {
            const proposed = result.proposedAllocation.find(p => p.vesselIMO === original.vesselIMO);
            const hasChanged = proposed && proposed.assignedDock !== original.assignedDock;
            return {
                vesselIMO: original.vesselIMO,
                originalDock: original.assignedDock,
                proposedDock: proposed?.assignedDock || original.assignedDock,
                hasChanged
            };
        });
    }

    formatDelayToHours(minutes: number): string {
        if (minutes === undefined || minutes === null) return '-';
        const hours = minutes / 60;
        return `${hours.toFixed(2)} hours`;
    }

    formatImprovement(percent: number): string {
        if (percent === undefined || percent === null) return '-';
        return `${percent.toFixed(2)}%`;
    }

    private formatDate(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    clearForm(): void {
        this.form.reset();
        this.result.set(null);
        this.errorMessage.set(null);
        this.applySuccess.set(false);
    }
}

/**
 * Active Incidents Widget Component
 * Dashboard widget to highlight active incidents
 * User Story 4.1.13 - Sub-issue #519
 */
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmIconImports } from '@spartan-ng/helm/icon';
import { provideIcons } from '@ng-icons/core';
import { lucideAlertTriangle, lucideChevronRight } from '@ng-icons/lucide';

import { IncidentService } from '@app/core/services/incident.service';
import { Incident, IncidentSeverity } from '@app/domain/models/incident/incident.model';

@Component({
    selector: 'app-active-incidents-widget',
    standalone: true,
    imports: [
        CommonModule,
        ...HlmButtonImports,
        ...HlmIconImports
    ],
    providers: [
        provideIcons({ lucideAlertTriangle, lucideChevronRight })
    ],
    template: `
        <div class="widget" [class]="widgetClass()">
            <div class="widget-header">
                <div class="widget-title">
                    <ng-icon hlm name="lucideAlertTriangle" class="h-4 w-4" />
                    <span>Active Incidents</span>
                </div>
                <div class="widget-count" [class]="countClass()">
                    {{ activeIncidents().length }}
                </div>
            </div>
            
            @if (activeIncidents().length > 0) {
                <div class="incidents-list">
                    @for (incident of displayedIncidents(); track incident.id) {
                        <div class="incident-item">
                            <span class="severity-dot" [class]="getSeverityDotClass(incident.severity)"></span>
                            <span class="incident-id">{{ incident.id }}</span>
                            <span class="incident-time">{{ getTimeActive(incident) }}</span>
                        </div>
                    }
                    @if (activeIncidents().length > 5) {
                        <div class="more-incidents">
                            +{{ activeIncidents().length - 5 }} more
                        </div>
                    }
                </div>
            } @else {
                <div class="no-incidents">
                    No active incidents
                </div>
            }
            
            <button class="view-all-btn" (click)="navigateToIncidents()">
                View All
                <ng-icon hlm name="lucideChevronRight" class="h-3 w-3" />
            </button>
        </div>
    `,
    styles: [`
        .widget {
            background: hsl(var(--card));
            border-radius: 0.75rem;
            padding: 1rem;
            border: 1px solid hsl(var(--border));
            transition: all 0.2s;
            
            &:hover {
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            }
            
            &.critical {
                border-color: hsl(0, 72%, 51%);
                background: linear-gradient(to bottom right, hsl(0, 72%, 97%), hsl(var(--card)));
            }
            
            &.major {
                border-color: hsl(24, 95%, 53%);
                background: linear-gradient(to bottom right, hsl(24, 95%, 97%), hsl(var(--card)));
            }
        }
        
        .widget-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 0.75rem;
        }
        
        .widget-title {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-weight: 600;
            color: hsl(var(--foreground));
        }
        
        .widget-count {
            font-size: 1.5rem;
            font-weight: 700;
            
            &.critical { color: hsl(0, 72%, 51%); }
            &.major { color: hsl(24, 95%, 53%); }
            &.minor { color: hsl(142, 76%, 36%); }
            &.none { color: hsl(var(--muted-foreground)); }
        }
        
        .incidents-list {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            margin-bottom: 0.75rem;
        }
        
        .incident-item {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 0.875rem;
            color: hsl(var(--muted-foreground));
        }
        
        .severity-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            
            &.critical { background: hsl(0, 72%, 51%); }
            &.major { background: hsl(24, 95%, 53%); }
            &.minor { background: hsl(142, 76%, 36%); }
        }
        
        .incident-id {
            font-weight: 500;
            color: hsl(var(--foreground));
        }
        
        .incident-time {
            margin-left: auto;
            font-size: 0.75rem;
        }
        
        .more-incidents {
            font-size: 0.75rem;
            color: hsl(var(--muted-foreground));
            font-style: italic;
        }
        
        .no-incidents {
            text-align: center;
            color: hsl(var(--muted-foreground));
            padding: 1rem 0;
            font-size: 0.875rem;
        }
        
        .view-all-btn {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.25rem;
            padding: 0.5rem;
            background: hsl(var(--muted));
            border: none;
            border-radius: 0.375rem;
            color: hsl(var(--foreground));
            font-size: 0.875rem;
            cursor: pointer;
            transition: background 0.2s;
            
            &:hover {
                background: hsl(var(--muted) / 0.8);
            }
        }
    `]
})
export class ActiveIncidentsWidgetComponent implements OnInit {
    private incidentService = inject(IncidentService);
    private router = inject(Router);

    activeIncidents = signal<Incident[]>([]);
    loading = signal(false);

    // Computed: highest severity among active incidents
    highestSeverity = computed((): IncidentSeverity | null => {
        const incidents = this.activeIncidents();
        if (incidents.length === 0) return null;

        const severityOrder: IncidentSeverity[] = ['CRITICAL', 'MAJOR', 'MINOR'];
        for (const sev of severityOrder) {
            if (incidents.some(i => i.severity === sev)) return sev;
        }
        return 'MINOR';
    });

    // Computed: widget class based on highest severity
    widgetClass = computed(() => {
        const sev = this.highestSeverity();
        if (sev === 'CRITICAL') return 'critical';
        if (sev === 'MAJOR') return 'major';
        return '';
    });

    // Computed: count class based on highest severity
    countClass = computed(() => {
        const sev = this.highestSeverity();
        if (sev === 'CRITICAL') return 'critical';
        if (sev === 'MAJOR') return 'major';
        if (sev === 'MINOR') return 'minor';
        return 'none';
    });

    // Computed: top 5 incidents for display
    displayedIncidents = computed(() => {
        return this.activeIncidents().slice(0, 5);
    });

    ngOnInit(): void {
        this.loadActiveIncidents();
        // Refresh every 30 seconds
        setInterval(() => this.loadActiveIncidents(), 30000);
    }

    loadActiveIncidents(): void {
        this.incidentService.getActive().subscribe({
            next: (incidents) => {
                // Sort by severity (critical first)
                const sorted = incidents.sort((a, b) => {
                    const order: Record<IncidentSeverity, number> = {
                        'CRITICAL': 0, 'MAJOR': 1, 'MINOR': 2
                    };
                    return order[a.severity] - order[b.severity];
                });
                this.activeIncidents.set(sorted);
            },
            error: (err) => {
                console.error('Error loading active incidents:', err);
            }
        });
    }

    getSeverityDotClass(severity: IncidentSeverity): string {
        return severity.toLowerCase();
    }

    getTimeActive(incident: Incident): string {
        const start = new Date(incident.startTime);
        const now = new Date();
        const minutes = Math.floor((now.getTime() - start.getTime()) / 60000);

        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h`;
        const days = Math.floor(hours / 24);
        return `${days}d`;
    }

    navigateToIncidents(): void {
        this.router.navigate(['/incidents']);
    }
}

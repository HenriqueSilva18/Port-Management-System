import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS } from '../models/vessel-status.enum';

/**
 * Tooltip component to display vessel status information
 */
@Component({
  selector: 'app-status-tooltip',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="status-tooltip" *ngIf="visible" [style.left.px]="x" [style.top.px]="y">
      <div class="tooltip-header" [style.background-color]="getStatusColor()">
        <span class="status-icon">{{ getStatusIcon() }}</span>
        <span class="status-label">{{ getStatusLabel() }}</span>
      </div>
      <div class="tooltip-body">
        <p class="status-description">{{ getStatusDescription() }}</p>
        <div class="vessel-info" *ngIf="vesselIMO">
          <strong>Vessel:</strong> {{ vesselIMO }}
        </div>
        <div class="last-updated" *ngIf="lastUpdated">
          <small>Updated: {{ lastUpdated | date:'short' }}</small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .status-tooltip {
      position: fixed;
      z-index: 10000;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      min-width: 200px;
      max-width: 300px;
      pointer-events: none;
      font-family: Arial, sans-serif;
      overflow: hidden;
    }

    .tooltip-header {
      padding: 10px 15px;
      color: white;
      font-weight: bold;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .status-icon {
      font-size: 20px;
    }

    .status-label {
      font-size: 14px;
      text-transform: uppercase;
    }

    .tooltip-body {
      padding: 12px 15px;
      color: #333;
    }

    .status-description {
      margin: 0 0 10px 0;
      font-size: 13px;
      line-height: 1.4;
    }

    .vessel-info {
      margin-bottom: 8px;
      font-size: 12px;
    }

    .vessel-info strong {
      color: #555;
    }

    .last-updated {
      color: #888;
      font-size: 11px;
      border-top: 1px solid #eee;
      padding-top: 8px;
      margin-top: 8px;
    }
  `]
})
export class StatusTooltipComponent {
  @Input() visible = false;
  @Input() x = 0;
  @Input() y = 0;
  @Input() status: VesselOperationalStatus | null = null;
  @Input() vesselIMO: string | null = null;
  @Input() lastUpdated: Date | null = null;

  getStatusColor(): string {
    if (!this.status) return '#666';
    const config = VESSEL_STATUS_CONFIGS[this.status];
    return `#${config.color.toString(16).padStart(6, '0')}`;
  }

  getStatusIcon(): string {
    if (!this.status) return '❓';
    return VESSEL_STATUS_CONFIGS[this.status].icon;
  }

  getStatusLabel(): string {
    if (!this.status) return 'Unknown';
    return VESSEL_STATUS_CONFIGS[this.status].label;
  }

  getStatusDescription(): string {
    if (!this.status) return 'Status information not available';
    return VESSEL_STATUS_CONFIGS[this.status].description;
  }
}

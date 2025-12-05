import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS, VesselStatusConfig } from '../models/vessel-status.enum';

/**
 * Legend component to display all possible vessel statuses
 */
@Component({
  selector: 'app-status-legend',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="status-legend">
      <div class="legend-header">
        <h3>Vessel Status Legend</h3>
        <button class="toggle-btn" (click)="toggleCollapsed()">
          {{ collapsed ? '▼' : '▲' }}
        </button>
      </div>
      <div class="legend-body" *ngIf="!collapsed">
        <div class="legend-item" *ngFor="let item of statusItems">
          <div class="status-indicator" [style.background-color]="getColorHex(item.config.color)">
            <span class="status-icon">{{ item.config.icon }}</span>
          </div>
          <div class="status-info">
            <div class="status-name">{{ item.config.label }}</div>
            <div class="status-desc">{{ item.config.description }}</div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .status-legend {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(255, 255, 255, 0.95);
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      min-width: 280px;
      max-width: 350px;
      z-index: 1000;
      font-family: Arial, sans-serif;
    }

    .legend-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 15px;
      background: #2c3e50;
      color: white;
      border-radius: 8px 8px 0 0;
    }

    .legend-header h3 {
      margin: 0;
      font-size: 14px;
      font-weight: bold;
    }

    .toggle-btn {
      background: none;
      border: none;
      color: white;
      font-size: 16px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .toggle-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      border-radius: 4px;
    }

    .legend-body {
      padding: 10px;
      max-height: 400px;
      overflow-y: auto;
    }

    .legend-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 10px;
      border-radius: 6px;
      margin-bottom: 8px;
      transition: background-color 0.2s;
    }

    .legend-item:hover {
      background: rgba(0, 0, 0, 0.05);
    }

    .legend-item:last-child {
      margin-bottom: 0;
    }

    .status-indicator {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
    }

    .status-icon {
      font-size: 20px;
    }

    .status-info {
      flex: 1;
    }

    .status-name {
      font-weight: bold;
      font-size: 13px;
      color: #2c3e50;
      margin-bottom: 4px;
    }

    .status-desc {
      font-size: 11px;
      color: #666;
      line-height: 1.4;
    }
  `]
})
export class StatusLegendComponent {
  collapsed = false;
  statusItems: Array<{ status: VesselOperationalStatus; config: VesselStatusConfig }> = [];

  constructor() {
    // Initialize status items from config
    this.statusItems = Object.entries(VESSEL_STATUS_CONFIGS).map(([status, config]) => ({
      status: status as VesselOperationalStatus,
      config
    }));
  }

  toggleCollapsed(): void {
    this.collapsed = !this.collapsed;
  }

  getColorHex(color: number): string {
    return `#${color.toString(16).padStart(6, '0')}`;
  }
}

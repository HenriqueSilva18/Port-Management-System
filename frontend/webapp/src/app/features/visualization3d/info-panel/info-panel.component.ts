import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VESSEL_STATUS_CONFIGS, VesselOperationalStatus } from '../models/vessel-status.enum';

export interface InfoPanelData {
  type: 'dock' | 'yard' | 'warehouse' | 'vessel' | 'crane' | 'container';
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  details: { [key: string]: any };
}

@Component({
  selector: 'app-info-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './info-panel.component.html',
  styleUrls: ['./info-panel.component.scss']
})
export class InfoPanelComponent {
  @Input() data: InfoPanelData | null = null;
  @Output() close = new EventEmitter<void>();

  public statusConfigs = VESSEL_STATUS_CONFIGS;
  public statusList = Object.values(VesselOperationalStatus);

  onClose(): void {
    this.close.emit();
  }

  getTypeLabel(): string {
    // For vessels, use the name if available
    if (this.data?.type === 'vessel' && this.data?.name) {
      return this.data.name;
    }

    switch (this.data?.type) {
      case 'dock': return 'Dock';
      case 'yard': return 'Container Yard';
      case 'warehouse': return 'Warehouse';
      case 'vessel': return 'Vessel';
      case 'crane': return 'Crane';
      case 'container': return 'Cargo Container';
      default: return 'Unknown';
    }
  }

  getDetailEntries(): Array<{ key: string; value: any }> {
    if (!this.data?.details) return [];
    return Object.entries(this.data.details).map(([key, value]) => ({ key, value }));
  }
}

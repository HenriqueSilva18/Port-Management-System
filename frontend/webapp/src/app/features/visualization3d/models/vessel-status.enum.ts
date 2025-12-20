/**
 * Vessel operational status enumeration
 * Represents the current operational state of a vessel in the port
 */
export enum VesselOperationalStatus {
  WAITING = 'WAITING',
  LOADING = 'LOADING',
  UNLOADING = 'UNLOADING',
  DOCKED = 'DOCKED',
  DEPARTING = 'DEPARTING',
  ARRIVING = 'ARRIVING'
}

/**
 * Visual configuration for each vessel status
 */
export interface VesselStatusConfig {
  color: number;
  icon: string;
  label: string;
  description: string;
}

/**
 * Status visual configurations
 */
export const VESSEL_STATUS_CONFIGS: Record<VesselOperationalStatus, VesselStatusConfig> = {
  [VesselOperationalStatus.WAITING]: {
    color: 0xffa500, // Orange
    icon: '⏳',
    label: 'Waiting',
    description: 'Vessel is waiting for dock assignment or clearance'
  },
  [VesselOperationalStatus.LOADING]: {
    color: 0x00ff00, // Green
    icon: '📦',
    label: 'Loading',
    description: 'Cargo is being loaded onto the vessel'
  },
  [VesselOperationalStatus.UNLOADING]: {
    color: 0x0000ff, // Blue
    icon: '📤',
    label: 'Unloading',
    description: 'Cargo is being unloaded from the vessel'
  },
  [VesselOperationalStatus.DOCKED]: {
    color: 0xffff00, // Yellow
    icon: '⚓',
    label: 'Docked',
    description: 'Vessel is docked and idle'
  },
  [VesselOperationalStatus.DEPARTING]: {
    color: 0xff0000, // Red
    icon: '🚢',
    label: 'Departing',
    description: 'Vessel is departing from the port'
  },
  [VesselOperationalStatus.ARRIVING]: {
    color: 0x00ffff, // Cyan
    icon: '⛴️',
    label: 'Arriving',
    description: 'Vessel is approaching the port'
  }
};

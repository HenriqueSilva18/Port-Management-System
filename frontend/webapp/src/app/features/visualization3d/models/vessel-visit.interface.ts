/**
 * Vessel Visit Data Models
 * Defines the structure for vessel visit data from approved notifications
 */

export interface VesselVisitDto {
  notificationId: string;
  vesselIMO: string;
  vesselName?: string;
  vesselTypeName?: string;
  assignedDock: string;
  expectedArrival: string;
  expectedDeparture: string;
  cargoType?: string;
  cargoVolume?: number;
}

import { ValidationError } from '../../shared/errors';

/**
 * Represents a cargo operation within a vessel visit
 */
export interface CargoOperation {
  operationId: string;
  cargoType: string;
  quantity: number;
  operationType: 'LOAD' | 'UNLOAD';
  estimatedDuration: number; // in seconds
}

/**
 * Status of a Vessel Visit Notification
 */
export enum VVNStatus {
  SCHEDULED = 'SCHEDULED',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

/**
 * Vessel Visit Notification Entity
 * Represents a scheduled vessel visit notification
 * Domain entity - framework independent
 */
export class VesselVisitNotification {
  private readonly id: string;
  private readonly vesselId: string;
  private readonly vesselName: string;
  private readonly estimatedArrival: Date;
  private readonly estimatedDeparture: Date;
  private readonly berthId: string;
  private readonly cargoOperations: CargoOperation[];
  private readonly status: VVNStatus;

  constructor(props: {
    id: string;
    vesselId: string;
    vesselName: string;
    estimatedArrival: Date;
    estimatedDeparture: Date;
    berthId: string;
    cargoOperations: CargoOperation[];
    status?: VVNStatus;
  }) {
    this.id = props.id;
    this.vesselId = props.vesselId;
    this.vesselName = props.vesselName;
    this.estimatedArrival = props.estimatedArrival;
    this.estimatedDeparture = props.estimatedDeparture;
    this.berthId = props.berthId;
    this.cargoOperations = props.cargoOperations || [];
    this.status = props.status || VVNStatus.SCHEDULED;

    this.validate();
  }

  /**
   * Validate the VVN data
   */
  private validate(): void {
    if (!this.id || this.id.trim().length === 0) {
      throw new ValidationError('id', 'VVN ID is required');
    }

    if (!this.vesselId || this.vesselId.trim().length === 0) {
      throw new ValidationError('vesselId', 'Vessel ID is required');
    }

    if (!this.vesselName || this.vesselName.trim().length === 0) {
      throw new ValidationError('vesselName', 'Vessel name is required');
    }

    if (!this.berthId || this.berthId.trim().length === 0) {
      throw new ValidationError('berthId', 'Berth ID is required');
    }

    if (!(this.estimatedArrival instanceof Date) || isNaN(this.estimatedArrival.getTime())) {
      throw new ValidationError('estimatedArrival', 'Estimated arrival must be a valid date');
    }

    if (!(this.estimatedDeparture instanceof Date) || isNaN(this.estimatedDeparture.getTime())) {
      throw new ValidationError('estimatedDeparture', 'Estimated departure must be a valid date');
    }

    if (this.estimatedArrival >= this.estimatedDeparture) {
      throw new ValidationError('estimatedDeparture', 'Estimated departure must be after estimated arrival');
    }
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getVesselId(): string {
    return this.vesselId;
  }

  getVesselName(): string {
    return this.vesselName;
  }

  getEstimatedArrival(): Date {
    return new Date(this.estimatedArrival);
  }

  getEstimatedDeparture(): Date {
    return new Date(this.estimatedDeparture);
  }

  getBerthId(): string {
    return this.berthId;
  }

  getCargoOperations(): CargoOperation[] {
    return [...this.cargoOperations];
  }

  getStatus(): VVNStatus {
    return this.status;
  }

  /**
   * Get total estimated duration of all cargo operations
   */
  getTotalEstimatedDuration(): number {
    return this.cargoOperations.reduce((total, op) => total + op.estimatedDuration, 0);
  }

  /**
   * Get estimated visit duration in seconds
   */
  getVisitDuration(): number {
    return Math.floor((this.estimatedDeparture.getTime() - this.estimatedArrival.getTime()) / 1000);
  }
}

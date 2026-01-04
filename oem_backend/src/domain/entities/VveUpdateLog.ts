/**
 * VVE Update Log Entity
 * Audit trail for all VVE updates (US 4.1.8)
 */

import { ValidationError } from '../../shared/errors';

/**
 * Types of VVE updates that can be logged
 */
export enum VveUpdateType {
    BERTH_DOCK = 'BERTH_DOCK',
    ARRIVAL = 'ARRIVAL',
    DEPARTURE = 'DEPARTURE',
    OPERATIONS = 'OPERATIONS',
    STATUS = 'STATUS'
}

/**
 * Dock discrepancy information
 */
export interface DockDiscrepancy {
    plannedDockId: string;
    actualDockId: string;
    warning: string;
}

/**
 * VVE Update Log Entity
 * Records all changes made to a Vessel Visit Execution for auditability
 */
export class VveUpdateLog {
    private id: string;
    private vveId: string;
    private updateType: VveUpdateType;
    private previousValues: Record<string, any>;
    private newValues: Record<string, any>;
    private dockDiscrepancy: DockDiscrepancy | null;
    private author: string;
    private timestamp: Date;

    constructor(props: {
        id: string;
        vveId: string;
        updateType: VveUpdateType;
        previousValues: Record<string, any>;
        newValues: Record<string, any>;
        dockDiscrepancy?: DockDiscrepancy | null;
        author: string;
        timestamp?: Date;
    }) {
        this.id = props.id;
        this.vveId = props.vveId;
        this.updateType = props.updateType;
        this.previousValues = props.previousValues;
        this.newValues = props.newValues;
        this.dockDiscrepancy = props.dockDiscrepancy || null;
        this.author = props.author;
        this.timestamp = props.timestamp || new Date();

        this.validate();
    }

    private validate(): void {
        if (!this.id || this.id.trim().length === 0) {
            throw new ValidationError('id', 'ID is required');
        }

        if (!this.vveId || this.vveId.trim().length === 0) {
            throw new ValidationError('vveId', 'VVE ID is required');
        }

        if (!this.author || this.author.trim().length === 0) {
            throw new ValidationError('author', 'Author is required');
        }
    }

    // Getters
    getId(): string {
        return this.id;
    }

    getVveId(): string {
        return this.vveId;
    }

    getUpdateType(): VveUpdateType {
        return this.updateType;
    }

    getPreviousValues(): Record<string, any> {
        return { ...this.previousValues };
    }

    getNewValues(): Record<string, any> {
        return { ...this.newValues };
    }

    getDockDiscrepancy(): DockDiscrepancy | null {
        return this.dockDiscrepancy ? { ...this.dockDiscrepancy } : null;
    }

    getAuthor(): string {
        return this.author;
    }

    getTimestamp(): Date {
        return new Date(this.timestamp);
    }

    /**
     * Check if this update has a dock discrepancy
     */
    hasDockDiscrepancy(): boolean {
        return this.dockDiscrepancy !== null;
    }
}

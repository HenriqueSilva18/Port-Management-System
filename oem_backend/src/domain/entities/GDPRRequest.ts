import crypto from 'crypto';

/**
 * GDPR Request Entity
 * Represents a user request for data rectification or deletion
 */
export enum GDPRRequestType {
    RECTIFICATION = 'RECTIFICATION',
    DELETION = 'DELETION'
}

export enum GDPRRequestStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    REJECTED = 'REJECTED'
}

export class GDPRRequest {
    private id: string;
    private userId: string;
    private type: GDPRRequestType;
    private data: string; // Description of data to change/change
    private status: GDPRRequestStatus;
    private createdAt: Date;
    private updatedAt: Date;

    constructor(props: {
        id?: string;
        userId: string;
        type: GDPRRequestType;
        data: string;
        status?: GDPRRequestStatus;
        createdAt?: Date;
        updatedAt?: Date;
    }) {
        this.id = props.id || crypto.randomUUID();
        this.userId = props.userId;
        this.type = props.type;
        this.data = props.data;
        this.status = props.status || GDPRRequestStatus.PENDING;
        this.createdAt = props.createdAt || new Date();
        this.updatedAt = props.updatedAt || new Date();
    }

    // Getters
    getId(): string { return this.id; }
    getUserId(): string { return this.userId; }
    getType(): GDPRRequestType { return this.type; }
    getData(): string { return this.data; }
    getStatus(): GDPRRequestStatus { return this.status; }
    getCreatedAt(): Date { return this.createdAt; }
    getUpdatedAt(): Date { return this.updatedAt; }
}

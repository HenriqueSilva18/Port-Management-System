import { Injectable } from '@angular/core';
import { NotificationDto } from '../../api/models/notification-dto';
import { NotificationInputDto } from '../../api/models/notification-input-dto';
import { Notification } from '../../domain/models/notification/notification.entity';
import { NotificationStatus } from '../../domain/models/notification/notification-status.value-object';
import { CargoType } from '../../domain/models/notification/cargo-type.value-object';
import { IMO } from '../../domain/models/vessel/imo.value-object';
import { NotificationStatus as ApiNotificationStatus } from '../../api/models/notification-status';
import { CargoType as ApiCargoType } from '../../api/models/cargo-type';

/**
 * NotificationMapper
 * Maps between NotificationDto (API layer) and Notification entity (Domain layer)
 */
@Injectable({ providedIn: 'root' })
export class NotificationMapper {
	/**
	 * Convert a NotificationDto from the API to a Notification domain entity
	 * @param dto The DTO from the API
	 * @returns A Notification domain entity
	 */
	toDomain(dto: NotificationDto): Notification {
		if (!dto) {
			throw new Error('Cannot map null or undefined NotificationDto to Notification entity');
		}

		console.log('=== Mapper toDomain ===');
		console.log('DTO:', dto);
		console.log('DTO status:', dto.status);
		console.log('DTO status type:', typeof dto.status);

		const imo = new IMO(dto.vesselIMO || '');
		// Handle case where status might be null/undefined - default to InProgress
		const status = (dto.status !== null && dto.status !== undefined)
			? this.mapStatusToDomain(dto.status)
			: NotificationStatus.InProgress;
		const cargoType = this.mapCargoTypeToDomain(dto.cargoType!);
		const expectedArrival = new Date(dto.expectedArrival || '');
		const expectedDeparture = new Date(dto.expectedDeparture || '');

		console.log('Mapped status:', status);

		return new Notification(
			dto.id || '',
			imo,
			dto.organizationId || '',
			expectedArrival,
			expectedDeparture,
			cargoType,
			dto.cargoVolume || 0,
			status,
			dto.assignedDock || undefined,
			dto.rejectionReason || undefined
		);
	}

	/**
	 * Convert a Notification domain entity to a NotificationInputDto for the API
	 * @param notification The Notification domain entity
	 * @returns A NotificationInputDto for the API
	 */
	toDto(notification: Notification): NotificationInputDto {
		if (!notification) {
			throw new Error('Cannot map null or undefined Notification entity to NotificationInputDto');
		}

		return {
			vesselIMO: notification.vesselIMO.toString(),
			expectedArrival: notification.expectedArrival.toISOString(),
			expectedDeparture: notification.expectedDeparture.toISOString(),
			cargoType: this.mapCargoTypeToApi(notification.cargoType),
			cargoVolume: notification.cargoVolume,
			specialRequirements: undefined,
			representativeCitizenId: undefined,
			crewInfo: undefined,
			manifests: undefined
		};
	}

	/**
	 * Map API NotificationStatus to domain NotificationStatus
	 */
	private mapStatusToDomain(apiStatus: ApiNotificationStatus): NotificationStatus {
		switch (apiStatus) {
			case 0:
				return NotificationStatus.InProgress;
			case 1:
				return NotificationStatus.Submitted;
			case 2:
				return NotificationStatus.Approved;
			case 3:
				return NotificationStatus.Rejected;
			case 4:
				return NotificationStatus.Withdrawn;
			default:
				return NotificationStatus.InProgress;
		}
	}

	/**
	 * Map domain NotificationStatus to API NotificationStatus
	 */
	private mapStatusToApi(status: NotificationStatus): ApiNotificationStatus {
		switch (status) {
			case NotificationStatus.InProgress:
				return 0;
			case NotificationStatus.Submitted:
				return 1;
			case NotificationStatus.Approved:
				return 2;
			case NotificationStatus.Rejected:
				return 3;
			case NotificationStatus.Withdrawn:
				return 4;
			default:
				return 0;
		}
	}

	/**
	 * Map API CargoType to domain CargoType
	 */
	private mapCargoTypeToDomain(apiCargoType: ApiCargoType): CargoType {
		switch (apiCargoType) {
			case 0:
				return CargoType.REFFER;
			case 1:
				return CargoType.CONSUMER_GOODS;
			case 2:
				return CargoType.ELECTRONICS;
			case 3:
				return CargoType.HAZMAT;
			case 4:
				return CargoType.OVERSIZED;
			default:
				return CargoType.CONSUMER_GOODS;
		}
	}

	/**
	 * Map domain CargoType to API CargoType
	 */
	private mapCargoTypeToApi(cargoType: CargoType): ApiCargoType {
		switch (cargoType) {
			case CargoType.REFFER:
				return 0;
			case CargoType.CONSUMER_GOODS:
				return 1;
			case CargoType.ELECTRONICS:
				return 2;
			case CargoType.HAZMAT:
				return 3;
			case CargoType.OVERSIZED:
				return 4;
			default:
				return 1;
		}
	}
}

import { Provider } from '@angular/core';
import { VesselRepositoryAdapter } from '../adapters/http/vessel.repository.adapter';
import { VesselTypeRepositoryAdapter } from '../adapters/http/vessel-type.repository.adapter';
import { NotificationRepositoryAdapter } from '../adapters/http/notification.repository.adapter';
import { VisitExecutionRepositoryAdapter } from '../adapters/http/visit-execution.repository.adapter';
import { DockRepositoryAdapter } from '../adapters/http/dock.repository.adapter';
import { StorageRepositoryAdapter } from '../adapters/http/storage.repository.adapter';
import { ResourceRepositoryAdapter } from '../adapters/http/resource.repository.adapter';
import { OrganizationRepositoryAdapter } from '../adapters/http/organization.repository.adapter';
import { AuthenticationServiceAdapter } from '../services/auth.service.adapter';
import { TranslationServiceAdapter } from '../services/translation.service.adapter';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

/**
 * Repository provider configuration for dependency injection.
 * Maps repository interfaces to their concrete HTTP adapter implementations.
 */
export const REPOSITORY_PROVIDERS: Provider[] = [
  {
    provide: 'IVesselRepository',
    useClass: VesselRepositoryAdapter
  },
  {
    provide: 'IVesselTypeRepository',
    useClass: VesselTypeRepositoryAdapter
  },
  {
    provide: 'INotificationRepository',
    useClass: NotificationRepositoryAdapter
  },
  {
    provide: 'IVisitExecutionRepository',
    useClass: VisitExecutionRepositoryAdapter
  },
  {
    provide: 'IDockRepository',
    useClass: DockRepositoryAdapter
  },
  {
    provide: 'IStorageRepository',
    useClass: StorageRepositoryAdapter
  },
  {
    provide: 'IResourceRepository',
    useClass: ResourceRepositoryAdapter
  },
  {
    provide: 'IOrganizationRepository',
    useClass: OrganizationRepositoryAdapter
  }
];

/**
 * Service provider configuration for dependency injection.
 * Maps service interfaces to their concrete adapter implementations.
 */
export const SERVICE_PROVIDERS: Provider[] = [
  {
    provide: AUTH_SERVICE_TOKEN,
    useClass: AuthenticationServiceAdapter
  },
  {
    provide: TRANSLATION_SERVICE_TOKEN,
    useClass: TranslationServiceAdapter
  }
];

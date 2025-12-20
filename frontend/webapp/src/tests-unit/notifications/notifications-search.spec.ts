/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { NotificationsSearch } from 'app/features/notifications/search/notifications-search';
import { ListNotificationsUseCase } from '@app/application/use-cases/notification/list-notifications.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { AuthService } from 'app/core/auth.service';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';
import { ValidationError } from '@app/domain/errors/validation.error';
import { NotFoundError } from '@app/domain/errors/not-found.error';

describe('NotificationsSearch Component - Unit Tests', () => {
	let component: NotificationsSearch;
	let fixture: ComponentFixture<NotificationsSearch>;
	let mockListUseCase: jasmine.SpyObj<ListNotificationsUseCase>;
	let mockTranslationService: any;
	let mockRouter: jasmine.SpyObj<Router>;
	let mockAuthService: jasmine.SpyObj<AuthService>;

	beforeEach(async () => {
		mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
			events: of()
		});
		mockRouter.createUrlTree.and.returnValue({} as any);
		mockRouter.serializeUrl.and.returnValue('');

		mockListUseCase = jasmine.createSpyObj('ListNotificationsUseCase', ['execute']);
		mockAuthService = jasmine.createSpyObj('AuthService', ['getCurrentUser']);

		mockTranslationService = {
			translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
		};

		await TestBed.configureTestingModule({
			imports: [NotificationsSearch, ReactiveFormsModule],
			providers: [
				FormBuilder,
				{ provide: ListNotificationsUseCase, useValue: mockListUseCase },
				{ provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
				{ provide: AuthService, useValue: mockAuthService },
				{ provide: Router, useValue: mockRouter },
				{ provide: ActivatedRoute, useValue: {} }
			]
		}).compileComponents();

		fixture = TestBed.createComponent(NotificationsSearch);
		component = fixture.componentInstance;
	});

	describe('Component Initialization', () => {
		it('should create the component', () => {
			expect(component).toBeTruthy();
		});

		it('should initialize form with null status', () => {
			expect(component.searchForm.get('status')?.value).toBeNull();
		});

		it('should load notifications on init', () => {
			mockListUseCase.execute.and.returnValue(of([]));
			fixture.detectChanges(); // Triggers ngOnInit

			expect(mockListUseCase.execute).toHaveBeenCalled();
		});
	});

	describe('Load Notifications', () => {
		it('should load all notifications when no filter is applied', (done) => {
			const mockNotifications: Notification[] = [
				{ id: '1' } as Notification,
				{ id: '2' } as Notification
			];
			mockListUseCase.execute.and.returnValue(of(mockNotifications));

			component.loadNotifications();

			setTimeout(() => {
				expect(component.notifications()).toEqual(mockNotifications);
				expect(component.loading()).toBeFalse();
				expect(component.errorMessage()).toBeNull();
				done();
			}, 100);
		});

		it('should load notifications with status filter', (done) => {
			component.searchForm.patchValue({ status: NotificationStatus.Approved });
			const mockNotifications: Notification[] = [{ id: '1' } as Notification];
			mockListUseCase.execute.and.returnValue(of(mockNotifications));

			component.loadNotifications();

			setTimeout(() => {
				expect(mockListUseCase.execute).toHaveBeenCalledWith({ status: NotificationStatus.Approved });
				expect(component.notifications()).toEqual(mockNotifications);
				done();
			}, 100);
		});

		it('should handle empty results', (done) => {
			mockListUseCase.execute.and.returnValue(of([]));

			component.loadNotifications();

			setTimeout(() => {
				expect(component.notifications()).toEqual([]);
				expect(component.loading()).toBeFalse();
				done();
			}, 100);
		});

		it('should handle ValidationError', (done) => {
			const error = new ValidationError('Invalid filter');
			mockListUseCase.execute.and.returnValue(throwError(() => error));

			component.loadNotifications();

			setTimeout(() => {
				expect(component.errorMessage()).toBe('Invalid filter');
				expect(component.notifications()).toEqual([]);
				expect(component.loading()).toBeFalse();
				done();
			}, 100);
		});

		it('should handle NotFoundError', (done) => {
			const error = new NotFoundError('No notifications found');
			mockListUseCase.execute.and.returnValue(throwError(() => error));

			component.loadNotifications();

			setTimeout(() => {
				expect(component.errorMessage()).toBe('No notifications found');
				expect(component.notifications()).toEqual([]);
				done();
			}, 100);
		});

		it('should handle generic errors', (done) => {
			const error = { error: 'Server error' };
			mockListUseCase.execute.and.returnValue(throwError(() => error));

			component.loadNotifications();

			setTimeout(() => {
				expect(component.errorMessage()).toBe('Server error');
				done();
			}, 100);
		});
	});

	describe('Search Functionality', () => {
		it('should trigger loadNotifications on search', () => {
			mockListUseCase.execute.and.returnValue(of([]));
			spyOn(component, 'loadNotifications');

			component.onSearch();

			expect(component.loadNotifications).toHaveBeenCalled();
		});
	});

	describe('Clear Functionality', () => {
		it('should reset form and reload notifications', () => {
			component.searchForm.patchValue({ status: NotificationStatus.Approved });
			mockListUseCase.execute.and.returnValue(of([]));

			component.onClear();

			expect(component.searchForm.get('status')?.value).toBeNull();
			expect(mockListUseCase.execute).toHaveBeenCalled();
		});
	});

	describe('Status Class Helper', () => {
		it('should return correct class for InProgress status', () => {
			expect(component.getStatusClass(NotificationStatus.InProgress)).toBe('status-in-progress');
		});

		it('should return correct class for Submitted status', () => {
			expect(component.getStatusClass(NotificationStatus.Submitted)).toBe('status-submitted');
		});

		it('should return correct class for Approved status', () => {
			expect(component.getStatusClass(NotificationStatus.Approved)).toBe('status-approved');
		});

		it('should return correct class for Rejected status', () => {
			expect(component.getStatusClass(NotificationStatus.Rejected)).toBe('status-rejected');
		});

		it('should return correct class for Withdrawn status', () => {
			expect(component.getStatusClass(NotificationStatus.Withdrawn)).toBe('status-withdrawn');
		});

		it('should return empty string for unknown status', () => {
			expect(component.getStatusClass(999 as NotificationStatus)).toBe('');
		});
	});
});

*/
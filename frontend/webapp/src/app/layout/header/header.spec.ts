import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Header } from './header';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';

describe('Header', () => {
	let component: Header;
	let fixture: ComponentFixture<Header>;
	let mockAuthService: any;
	let mockTranslationService: any;

	beforeEach(async () => {
		// Create mock services
		mockAuthService = {
			isAuthenticated: signal(true),
			userName: signal('Test User'),
			internalRole: signal('ADMIN'),
			internalRoleLoaded: signal(true),
			keycloakRoles: signal(['ADMIN'])
		};

		mockTranslationService = {
			lang: signal('en'),
			translate: jasmine.createSpy('translate').and.callFake((key: string) => key),
			setLanguage: jasmine.createSpy('setLanguage')
		};

		await TestBed.configureTestingModule({
			imports: [Header],
			providers: [
				{ provide: AUTH_SERVICE_TOKEN, useValue: mockAuthService },
				{ provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService }
			]
		})
			.compileComponents();

		fixture = TestBed.createComponent(Header);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Layout } from './layout';
import { AUTH_SERVICE_TOKEN } from '@app/application/ports/auth.service.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { PrivacyPolicyService } from '../core/services/privacy-policy.service';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

describe('Layout', () => {
	let component: Layout;
	let fixture: ComponentFixture<Layout>;
	let mockAuthService: any;
	let mockTranslationService: any;
	let mockPrivacyPolicyService: any;
	let mockMatDialog: any;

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

		mockPrivacyPolicyService = {
			getAcceptanceStatus: jasmine.createSpy('getAcceptanceStatus').and.returnValue(of({
				needsAcceptance: false,
				currentPolicy: null,
				hasAccepted: false
			}))
		};

		mockMatDialog = {
			open: jasmine.createSpy('open')
		};

		await TestBed.configureTestingModule({
			imports: [Layout],
			providers: [
				provideRouter([]),
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: AUTH_SERVICE_TOKEN, useValue: mockAuthService },
				{ provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
				{ provide: PrivacyPolicyService, useValue: mockPrivacyPolicyService },
				{ provide: MatDialog, useValue: mockMatDialog }
			]
		})
			.compileComponents();

		fixture = TestBed.createComponent(Layout);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});

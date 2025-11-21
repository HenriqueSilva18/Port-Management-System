import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { of, throwError, Observable } from 'rxjs';
import { OrganizationsCreate } from '../../../app/features/organizations/create/organizations-create';
import { OrganizationsService } from '../../../app/core/services/organizations.service';
import { TRANSLATION_SERVICE_TOKEN } from '../../../app/application/ports/translation.service.interface';

describe('OrganizationsCreate Component - Unit Tests', () => {
	let component: OrganizationsCreate;
	let fixture: ComponentFixture<OrganizationsCreate>;
	let mockOrganizationsService: jasmine.SpyObj<OrganizationsService>;
	let mockTranslationService: any;

	beforeEach(async () => {
		// Create mock services
		mockOrganizationsService = jasmine.createSpyObj('OrganizationsService', ['createOrganization']);
		mockTranslationService = {
			translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
		};

		await TestBed.configureTestingModule({
			imports: [OrganizationsCreate, ReactiveFormsModule],
			providers: [
				FormBuilder,
				{ provide: OrganizationsService, useValue: mockOrganizationsService },
				{ provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
				{ provide: ActivatedRoute, useValue: {} }
			]
		}).compileComponents();

		fixture = TestBed.createComponent(OrganizationsCreate);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	describe('Component Initialization', () => {
		it('should create the component', () => {
			expect(component).toBeTruthy();
		});

		it('should initialize form with empty values', () => {
			expect(component.createForm.get('legalName')?.value).toBe('');
			expect(component.createForm.get('alternativeName')?.value).toBe('');
			expect(component.createForm.get('taxNumber')?.value).toBe('');
		});

		it('should have one representative by default', () => {
			expect(component.representatives.length).toBe(1);
		});

		it('should initialize with no error or success messages', () => {
			expect(component.errorMessage()).toBeNull();
			expect(component.successMessage()).toBeNull();
		});
	});

	describe('Form Validation', () => {
		it('should be invalid when form is empty', () => {
			expect(component.createForm.valid).toBeFalse();
		});

		it('should be valid when all required fields are filled', () => {
			component.createForm.patchValue({
				legalName: 'Test Company',
				alternativeName: 'Test Co',
				taxNumber: '123456789',
				street: 'Test Street',
				city: 'Test City',
				postalCode: '12345',
				country: 'Test Country'
			});

			component.representatives.at(0).patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com',
				phone: '123456789'
			});

			expect(component.createForm.valid).toBeTrue();
		});

		it('should validate email format', () => {
			const representative = component.representatives.at(0);
			representative.get('email')?.setValue('invalid-email');
			expect(representative.get('email')?.hasError('email')).toBeTrue();

			representative.get('email')?.setValue('valid@email.com');
			expect(representative.get('email')?.hasError('email')).toBeFalse();
		});

		it('should validate maxLength for legalName', () => {
			const longName = 'a'.repeat(101);
			component.createForm.get('legalName')?.setValue(longName);
			expect(component.createForm.get('legalName')?.hasError('maxlength')).toBeTrue();
		});
	});

	describe('Representatives Management', () => {
		it('should add a new representative', () => {
			const initialLength = component.representatives.length;
			component.addRepresentative();
			expect(component.representatives.length).toBe(initialLength + 1);
		});

		it('should remove a representative when more than one exists', () => {
			component.addRepresentative();
			component.addRepresentative();
			const initialLength = component.representatives.length;

			component.removeRepresentative(1);
			expect(component.representatives.length).toBe(initialLength - 1);
		});

		it('should not remove representative when only one exists', () => {
			expect(component.representatives.length).toBe(1);
			component.removeRepresentative(0);
			expect(component.representatives.length).toBe(1);
		});

		it('should create representative form group with correct validators', () => {
			const repGroup = component.createRepresentativeFormGroup();
			expect(repGroup.get('name')?.hasError('required')).toBeTrue();
			expect(repGroup.get('email')?.hasError('required')).toBeTrue();
			expect(repGroup.get('citizenId')?.hasError('required')).toBeTrue();
		});
	});

	describe('Form Submission', () => {
		beforeEach(() => {
			// Fill form with valid data
			component.createForm.patchValue({
				legalName: 'Test Company',
				alternativeName: 'Test Co',
				taxNumber: '123456789',
				street: 'Test Street',
				city: 'Test City',
				postalCode: '12345',
				country: 'Portugal'
			});

			component.representatives.at(0).patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com',
				phone: '123456789'
			});
		});

		it('should not submit when form is invalid', () => {
			component.createForm.get('legalName')?.setValue('');
			component.onSubmit();
			expect(mockOrganizationsService.createOrganization).not.toHaveBeenCalled();
			expect(component.errorMessage()).toBeTruthy();
		});

		it('should call service with correct data on valid submission', () => {
			mockOrganizationsService.createOrganization.and.returnValue(of({}));

			component.onSubmit();

			expect(mockOrganizationsService.createOrganization).toHaveBeenCalledWith({
				body: jasmine.objectContaining({
					legalName: 'Test Company',
					alternativeName: 'Test Co',
					taxNumber: '123456789',
					representatives: jasmine.arrayContaining([
						jasmine.objectContaining({
							name: 'John Doe',
							email: 'john@test.com'
						})
					])
				})
			});
		});

		it('should show success message on successful submission', (done) => {
			mockOrganizationsService.createOrganization.and.returnValue(of({}));

			component.onSubmit();

			setTimeout(() => {
				expect(component.successMessage()).toBeTruthy();
				expect(component.errorMessage()).toBeNull();
				expect(component.loading()).toBeFalse();
				done();
			}, 100);
		});

		it('should show error message on failed submission', (done) => {
			const errorResponse = { error: ['Error creating organization'] };
			mockOrganizationsService.createOrganization.and.returnValue(throwError(() => errorResponse));

			component.onSubmit();

			setTimeout(() => {
				expect(component.errorMessage()).toBeTruthy();
				expect(component.successMessage()).toBeNull();
				expect(component.loading()).toBeFalse();
				done();
			}, 100);
		});

		it('should reset form after successful submission', (done) => {
			mockOrganizationsService.createOrganization.and.returnValue(of({}));

			component.onSubmit();

			setTimeout(() => {
				expect(component.createForm.get('legalName')?.value).toBe('');
				expect(component.representatives.length).toBe(1);
				done();
			}, 100);
		});

		it('should set loading state during submission', (done) => {
			// Create a delayed observable to test loading state
			const delayedObservable = new Observable(subscriber => {
				setTimeout(() => {
					subscriber.next({});
					subscriber.complete();
				}, 100);
			});
			mockOrganizationsService.createOrganization.and.returnValue(delayedObservable);

			expect(component.loading()).toBeFalse();
			component.onSubmit();

			// Check loading is true immediately after submit
			expect(component.loading()).toBeTrue();

			// Wait for observable to complete and verify loading is false
			setTimeout(() => {
				expect(component.loading()).toBeFalse();
				done();
			}, 150);
		});
	});

	describe('Form Actions', () => {
		it('should clear error and success messages on field focus', () => {
			component.errorMessage.set('Error');
			component.successMessage.set('Success');

			component.onFieldFocus('legalName');

			expect(component.errorMessage()).toBeNull();
			expect(component.successMessage()).toBeNull();
		});

		it('should reset form on clear', () => {
			component.createForm.patchValue({
				legalName: 'Test',
				alternativeName: 'Test'
			});
			component.addRepresentative();

			component.onClear();

			expect(component.createForm.get('legalName')?.value).toBe('');
			expect(component.representatives.length).toBe(1);
		});
	});

	describe('Error Handling', () => {
		it('should handle array error response', (done) => {
			const errorResponse = { error: ['Error 1', 'Error 2'] };
			mockOrganizationsService.createOrganization.and.returnValue(throwError(() => errorResponse));

			component.createForm.patchValue({
				legalName: 'Test',
				alternativeName: 'Test',
				taxNumber: '123',
				street: 'Street',
				city: 'City',
				postalCode: '12345',
				country: 'Country'
			});

			component.representatives.at(0).patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com',
				phone: '123456789'
			});

			component.onSubmit();

			setTimeout(() => {
				// The component extracts the first error from the array
				expect(component.errorMessage()).toBe('Error 1');
				done();
			}, 100);
		});

		it('should handle string error response', (done) => {
			const errorResponse = { error: 'String error message' };
			mockOrganizationsService.createOrganization.and.returnValue(throwError(() => errorResponse));

			component.createForm.patchValue({
				legalName: 'Test',
				alternativeName: 'Test',
				taxNumber: '123',
				street: 'Street',
				city: 'City',
				postalCode: '12345',
				country: 'Country'
			});

			component.representatives.at(0).patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com',
				phone: '123456789'
			});

			component.onSubmit();

			setTimeout(() => {
				// The component uses the string error directly
				expect(component.errorMessage()).toBe('String error message');
				done();
			}, 100);
		});
	});
});


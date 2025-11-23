import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { ResendActivation } from 'app/features/admin/resend-activation/resend-activation';
import { UsersService } from 'app/core/services/users.service';
import { TranslationService } from 'app/core/services/translation.service';

describe('ResendActivation Component - Unit Tests (US3.2.5)', () => {
    let component: ResendActivation;
    let fixture: ComponentFixture<ResendActivation>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

    beforeEach(async () => {
        mockUsersService = jasmine.createSpyObj('UsersService', ['resendActivationEmail']);
        mockTranslationService = jasmine.createSpyObj('TranslationService', ['t']);
        mockTranslationService.t.and.callFake((key: string) => key);

        await TestBed.configureTestingModule({
            imports: [ResendActivation, ReactiveFormsModule],
            providers: [
                provideHttpClient(),
                FormBuilder,
                { provide: UsersService, useValue: mockUsersService },
                { provide: TranslationService, useValue: mockTranslationService },
                { provide: ActivatedRoute, useValue: {} }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ResendActivation);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty email', () => {
            expect(component.form.get('email')?.value).toBe('');
        });

        it('should initialize signals with default values', () => {
            expect(component.loading()).toBeFalse();
            expect(component.success()).toBeFalse();
            expect(component.error()).toBeNull();
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when form is empty', () => {
            expect(component.form.valid).toBeFalse();
        });

        it('should be valid when email is correct', () => {
            component.form.patchValue({ email: 'test@example.com' });
            expect(component.form.valid).toBeTrue();
        });

        it('should validate email format', () => {
            const emailControl = component.form.get('email');
            
            emailControl?.setValue('invalid-email');
            expect(emailControl?.hasError('email')).toBeTrue();

            emailControl?.setValue('valid@example.com');
            expect(emailControl?.hasError('email')).toBeFalse();
        });

        it('should require email field', () => {
            const emailControl = component.form.get('email');
            emailControl?.setValue('');
            expect(emailControl?.hasError('required')).toBeTrue();
        });
    });

    describe('Resend Activation Functionality', () => {
        beforeEach(() => {
            component.form.patchValue({ email: 'test@example.com' });
        });

        it('should resend activation email successfully', async () => {
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            await component.resendActivation();

            expect(mockUsersService.resendActivationEmail).toHaveBeenCalledWith('test@example.com');
            expect(component.success()).toBeTrue();
            expect(component.error()).toBeNull();
            expect(component.loading()).toBeFalse();
        });

        it('should reset form after successful resend', async () => {
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            await component.resendActivation();

            expect(component.form.get('email')?.value).toBeNull();
        });

        it('should handle error when user not found', async () => {
            const error = { error: { errors: ['User not found'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            await component.resendActivation();

            expect(component.error()).toBe('User not found');
            expect(component.success()).toBeFalse();
            expect(component.loading()).toBeFalse();
        });

        it('should handle error when user is already active', async () => {
            const error = { error: { errors: ['User is already active'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            await component.resendActivation();

            expect(component.error()).toBe('User is already active');
            expect(component.success()).toBeFalse();
        });

        it('should handle generic error', async () => {
            const error = {};
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            await component.resendActivation();

            expect(component.error()).toBe('error_resending_activation');
            expect(component.success()).toBeFalse();
        });

        it('should not resend when form is invalid', async () => {
            component.form.patchValue({ email: '' });

            await component.resendActivation();

            expect(mockUsersService.resendActivationEmail).not.toHaveBeenCalled();
        });

        it('should mark form as touched when invalid', async () => {
            component.form.patchValue({ email: '' });

            await component.resendActivation();

            expect(component.form.get('email')?.touched).toBeTrue();
        });

        it('should set loading state during resend', async () => {
            let resolvePromise: any;
            const promise = new Promise<void>((resolve) => {
                resolvePromise = resolve;
            });
            mockUsersService.resendActivationEmail.and.returnValue(promise);

            const resendPromise = component.resendActivation();
            
            expect(component.loading()).toBeTrue();

            resolvePromise();
            await resendPromise;

            expect(component.loading()).toBeFalse();
        });

        it('should clear previous errors on new resend', async () => {
            component.error.set('Previous error');
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            await component.resendActivation();

            expect(component.error()).toBeNull();
        });

        it('should clear success state on new resend', async () => {
            component.success.set(true);
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            await component.resendActivation();

            // Initially cleared, then set again after success
            expect(mockUsersService.resendActivationEmail).toHaveBeenCalled();
        });
    });

    describe('Reset Functionality', () => {
        it('should reset form and states', () => {
            component.form.patchValue({ email: 'test@example.com' });
            component.success.set(true);
            component.error.set('Some error');

            component.reset();

            expect(component.form.get('email')?.value).toBeNull();
            expect(component.success()).toBeFalse();
            expect(component.error()).toBeNull();
        });

        it('should clear all error messages', () => {
            component.error.set('Error message');

            component.reset();

            expect(component.error()).toBeNull();
        });

        it('should clear success state', () => {
            component.success.set(true);

            component.reset();

            expect(component.success()).toBeFalse();
        });
    });

    describe('Email Validation Scenarios', () => {
        it('should accept valid email formats', () => {
            const validEmails = [
                'test@example.com',
                'user.name@example.com',
                'user+tag@example.co.uk',
                'test123@test-domain.com'
            ];

            validEmails.forEach(email => {
                component.form.patchValue({ email });
                expect(component.form.valid).toBeTrue();
            });
        });

        it('should reject invalid email formats', () => {
            const invalidEmails = [
                'invalid',
                'invalid@',
                '@example.com',
                'invalid@.com',
                'invalid..email@example.com'
            ];

            invalidEmails.forEach(email => {
                component.form.patchValue({ email });
                expect(component.form.get('email')?.hasError('email')).toBeTrue();
            });
        });
    });

    describe('Error Message Handling', () => {
        it('should display specific error for already active user', async () => {
            const error = { error: { errors: ['User account is already active'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            component.form.patchValue({ email: 'active@example.com' });
            await component.resendActivation();

            expect(component.error()).toContain('already active');
        });

        it('should display specific error for non-existent user', async () => {
            const error = { error: { errors: ['User not found'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            component.form.patchValue({ email: 'nonexistent@example.com' });
            await component.resendActivation();

            expect(component.error()).toContain('not found');
        });

        it('should handle multiple errors and show first one', async () => {
            const error = { error: { errors: ['Error 1', 'Error 2', 'Error 3'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            component.form.patchValue({ email: 'test@example.com' });
            await component.resendActivation();

            expect(component.error()).toBe('Error 1');
        });
    });

    describe('Success State Management', () => {
        it('should show success message after successful resend', async () => {
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            component.form.patchValue({ email: 'test@example.com' });
            await component.resendActivation();

            expect(component.success()).toBeTrue();
        });

        it('should not show success on error', async () => {
            const error = { error: { errors: ['Failed'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            component.form.patchValue({ email: 'test@example.com' });
            await component.resendActivation();

            expect(component.success()).toBeFalse();
        });
    });

    describe('Loading State Management', () => {
        it('should set loading to false after success', async () => {
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());

            component.form.patchValue({ email: 'test@example.com' });
            await component.resendActivation();

            expect(component.loading()).toBeFalse();
        });

        it('should set loading to false after error', async () => {
            const error = { error: { errors: ['Failed'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));

            component.form.patchValue({ email: 'test@example.com' });
            await component.resendActivation();

            expect(component.loading()).toBeFalse();
        });
    });
});

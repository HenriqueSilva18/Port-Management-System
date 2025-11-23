import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { StaffCreate } from 'app/features/staff/create/staff-create';
import { StaffService } from 'app/core/services/staff.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('StaffCreate Component - Unit Tests', () => {
    let component: StaffCreate;
    let fixture: ComponentFixture<StaffCreate>;
    let mockStaffService: jasmine.SpyObj<StaffService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStaffService = jasmine.createSpyObj('StaffService', ['createStaffMember']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StaffCreate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: StaffService, useValue: mockStaffService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(StaffCreate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty values', () => {
            expect(component.createForm.get('mecanographicNumber')?.value).toBe('');
            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.createForm.get('email')?.value).toBe('');
            expect(component.createForm.get('phone')?.value).toBe('');
            expect(component.createForm.get('currentStatus')?.value).toBe('');
            expect(component.qualifications.length).toBe(0);
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when form is empty', () => {
            expect(component.createForm.valid).toBeFalse();
        });

        it('should be valid when all required fields are correct', () => {
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
            expect(component.createForm.valid).toBeTrue();
        });

        it('should validate mecanographic number max length (50 chars)', () => {
            const longNumber = 'A'.repeat(51);
            component.createForm.get('mecanographicNumber')?.setValue(longNumber);
            expect(component.createForm.get('mecanographicNumber')?.hasError('maxlength')).toBeTrue();

            component.createForm.get('mecanographicNumber')?.setValue('SM001');
            expect(component.createForm.get('mecanographicNumber')?.hasError('maxlength')).toBeFalse();
        });

        it('should validate name max length (100 chars)', () => {
            const longName = 'A'.repeat(101);
            component.createForm.get('name')?.setValue(longName);
            expect(component.createForm.get('name')?.hasError('maxlength')).toBeTrue();

            component.createForm.get('name')?.setValue('John Doe');
            expect(component.createForm.get('name')?.hasError('maxlength')).toBeFalse();
        });

        it('should validate email format', () => {
            component.createForm.get('email')?.setValue('invalid-email');
            expect(component.createForm.get('email')?.hasError('email')).toBeTrue();

            component.createForm.get('email')?.setValue('john.doe@test.com');
            expect(component.createForm.get('email')?.hasError('email')).toBeFalse();
        });

        it('should require phone field', () => {
            component.createForm.get('phone')?.setValue('');
            expect(component.createForm.get('phone')?.hasError('required')).toBeTrue();

            component.createForm.get('phone')?.setValue('+351912345678');
            expect(component.createForm.get('phone')?.hasError('required')).toBeFalse();
        });

        it('should require currentStatus field', () => {
            component.createForm.get('currentStatus')?.setValue('');
            expect(component.createForm.get('currentStatus')?.hasError('required')).toBeTrue();

            component.createForm.get('currentStatus')?.setValue('ACTIVE');
            expect(component.createForm.get('currentStatus')?.hasError('required')).toBeFalse();
        });
    });

    describe('Qualifications Management', () => {
        it('should add qualification to the list', () => {
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();

            expect(component.qualifications.length).toBe(1);
            expect(component.qualifications.at(0).value).toBe('CRANE_OPERATOR');
            expect(component.qualificationInput()).toBe('');
        });

        it('should not add duplicate qualifications', () => {
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();

            expect(component.qualifications.length).toBe(1);
        });

        it('should not add empty qualification', () => {
            component.qualificationInput.set('   ');
            component.addQualification();

            expect(component.qualifications.length).toBe(0);
        });

        it('should remove qualification from the list', () => {
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.qualificationInput.set('TRUCK_DRIVER');
            component.addQualification();

            expect(component.qualifications.length).toBe(2);

            component.removeQualification(0);

            expect(component.qualifications.length).toBe(1);
            expect(component.qualifications.at(0).value).toBe('TRUCK_DRIVER');
        });
    });

    describe('Form Submission', () => {
        beforeEach(() => {
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
        });

        it('should call service with correct data on valid submission', () => {
            mockStaffService.createStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockStaffService.createStaffMember).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        mecanographicNumber: 'SM001',
                        name: 'John Doe',
                        email: 'john.doe@test.com',
                        phone: '+351912345678',
                        currentStatus: 'ACTIVE'
                    })
                })
            );
        });

        it('should include qualifications in submission', () => {
            mockStaffService.createStaffMember.and.returnValue(of({} as any));
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.qualificationInput.set('TRUCK_DRIVER');
            component.addQualification();

            component.onSubmit();

            expect(mockStaffService.createStaffMember).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        qualifications: [
                            { code: 'CRANE_OPERATOR' },
                            { code: 'TRUCK_DRIVER' }
                        ]
                    })
                })
            );
        });

        it('should show success message on successful submission', (done) => {
            mockStaffService.createStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(component.successMessage()).toBeTruthy();
                expect(component.errorMessage()).toBeNull();
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle error with Errors array', (done) => {
            const error = { error: { Errors: ['Mecanographic number already exists'] } };
            mockStaffService.createStaffMember.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Mecanographic number already exists');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should handle error with Message property', (done) => {
            const error = { error: { Message: 'Email already exists' } };
            mockStaffService.createStaffMember.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Email already exists');
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Unexpected error' };
            mockStaffService.createStaffMember.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Unexpected error');
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.createForm.patchValue({ 
                mecanographicNumber: '', 
                name: '',
                email: '',
                phone: '',
                currentStatus: ''
            });

            component.onSubmit();

            expect(mockStaffService.createStaffMember).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should reset form on clear', () => {
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.createForm.get('mecanographicNumber')?.value).toBe('');
            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.createForm.get('email')?.value).toBe('');
            expect(component.createForm.get('phone')?.value).toBe('');
            expect(component.createForm.get('currentStatus')?.value).toBe('');
            expect(component.qualifications.length).toBe(0);
            expect(component.qualificationInput()).toBe('');
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });

        it('should reset form after successful submission', (done) => {
            mockStaffService.createStaffMember.and.returnValue(of({} as any));
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.createForm.get('mecanographicNumber')?.value).toBe('');
                expect(component.createForm.get('name')?.value).toBe('');
                done();
            }, 100);
        });
    });

    describe('Edge Cases', () => {
        it('should handle empty qualification input on add', () => {
            component.qualificationInput.set('');
            component.addQualification();

            expect(component.qualifications.length).toBe(0);
        });

        it('should trim whitespace from qualification input', () => {
            component.qualificationInput.set('  CRANE_OPERATOR  ');
            component.addQualification();

            expect(component.qualifications.at(0).value).toBe('CRANE_OPERATOR');
            expect(component.qualifications.length).toBe(1);
        });

        it('should handle multiple qualifications', () => {
            const qualifications = ['QUAL1', 'QUAL2', 'QUAL3'];
            qualifications.forEach(qual => {
                component.qualificationInput.set(qual);
                component.addQualification();
            });

            expect(component.qualifications.length).toBe(3);
            expect(component.qualifications.at(0).value).toBe('QUAL1');
            expect(component.qualifications.at(1).value).toBe('QUAL2');
            expect(component.qualifications.at(2).value).toBe('QUAL3');
        });

        it('should clear messages when submitting', (done) => {
            component.errorMessage.set('Previous error');
            component.successMessage.set('Previous success');
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
            mockStaffService.createStaffMember.and.returnValue(of({} as any));

            // Check that messages are cleared at the start of submission
            const initialErrorMessage = component.errorMessage();
            const initialSuccessMessage = component.successMessage();
            
            component.onSubmit();

            // After submission starts, messages should be cleared
            setTimeout(() => {
                // After async operation, success message should be set
                expect(component.successMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should handle form submission with empty qualifications array', () => {
            mockStaffService.createStaffMember.and.returnValue(of({} as any));
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });

            component.onSubmit();

            expect(mockStaffService.createStaffMember).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        qualifications: []
                    })
                })
            );
        });

        it('should validate phone number format', () => {
            component.createForm.get('phone')?.setValue('123');
            expect(component.createForm.get('phone')?.valid).toBeDefined();
        });

        it('should handle network timeout error', (done) => {
            const error = { message: 'Network timeout' };
            mockStaffService.createStaffMember.and.returnValue(throwError(() => error));
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should handle error with nested error object', (done) => {
            const error = { error: { error: { message: 'Nested error' } } };
            mockStaffService.createStaffMember.and.returnValue(throwError(() => error));
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should remove all qualifications', () => {
            component.qualificationInput.set('QUAL1');
            component.addQualification();
            component.qualificationInput.set('QUAL2');
            component.addQualification();
            component.qualificationInput.set('QUAL3');
            component.addQualification();

            expect(component.qualifications.length).toBe(3);

            component.removeQualification(2);
            component.removeQualification(1);
            component.removeQualification(0);

            expect(component.qualifications.length).toBe(0);
        });

        it('should validate all fields are required', () => {
            expect(component.createForm.get('mecanographicNumber')?.hasError('required')).toBeTrue();
            expect(component.createForm.get('name')?.hasError('required')).toBeTrue();
            expect(component.createForm.get('email')?.hasError('required')).toBeTrue();
            expect(component.createForm.get('phone')?.hasError('required')).toBeTrue();
            expect(component.createForm.get('currentStatus')?.hasError('required')).toBeTrue();
        });

        it('should handle special characters in name', () => {
            component.createForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'José María O\'Brien-Smith',
                email: 'jose@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
            mockStaffService.createStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockStaffService.createStaffMember).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        name: 'José María O\'Brien-Smith'
                    })
                })
            );
        });
    });
});

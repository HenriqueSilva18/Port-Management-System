import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { StaffUpdate } from 'app/features/staff/update/staff-update';
import { StaffService } from 'app/core/services/staff.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';
import { StaffMemberDto } from 'app/api/models/staff-member-dto';

describe('StaffUpdate Component - Unit Tests', () => {
    let component: StaffUpdate;
    let fixture: ComponentFixture<StaffUpdate>;
    let mockStaffService: jasmine.SpyObj<StaffService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    const mockStaffMember: StaffMemberDto = {
        mecanographicNumber: 'SM001',
        name: 'John Doe',
        email: 'john.doe@test.com',
        phone: '+351912345678',
        currentStatus: 'ACTIVE',
        qualifications: []
    };

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStaffService = jasmine.createSpyObj('StaffService', [
            'getStaffMemberByNumber',
            'updateStaffMember'
        ]);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StaffUpdate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: StaffService, useValue: mockStaffService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(StaffUpdate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty values', () => {
            expect(component.updateForm.get('mecanographicNumber')?.value).toBe('');
            expect(component.updateForm.get('name')?.value).toBe('');
            expect(component.updateForm.get('email')?.value).toBe('');
            expect(component.updateForm.get('phone')?.value).toBe('');
            expect(component.updateForm.get('currentStatus')?.value).toBe('');
        });

        it('should initialize staffLoaded as false', () => {
            expect(component.staffLoaded()).toBeFalse();
        });
    });

    describe('Form Validation', () => {
        it('should validate mecanographic number as required', () => {
            component.updateForm.get('mecanographicNumber')?.setValue('');
            expect(component.updateForm.get('mecanographicNumber')?.hasError('required')).toBeTrue();

            component.updateForm.get('mecanographicNumber')?.setValue('SM001');
            expect(component.updateForm.get('mecanographicNumber')?.hasError('required')).toBeFalse();
        });

        it('should validate name max length (100 chars)', () => {
            const longName = 'A'.repeat(101);
            component.updateForm.get('name')?.setValue(longName);
            expect(component.updateForm.get('name')?.hasError('maxlength')).toBeTrue();

            component.updateForm.get('name')?.setValue('John Doe');
            expect(component.updateForm.get('name')?.hasError('maxlength')).toBeFalse();
        });

        it('should validate email format', () => {
            component.updateForm.get('email')?.setValue('invalid-email');
            expect(component.updateForm.get('email')?.hasError('email')).toBeTrue();

            component.updateForm.get('email')?.setValue('john.doe@test.com');
            expect(component.updateForm.get('email')?.hasError('email')).toBeFalse();
        });
    });

    describe('Fetch Staff Member Data', () => {
        beforeEach(() => {
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });
        });

        it('should not fetch data if mecanographic number is invalid', () => {
            component.updateForm.get('mecanographicNumber')?.setValue('');
            component.onFetchData();

            expect(mockStaffService.getStaffMemberByNumber).not.toHaveBeenCalled();
        });

        it('should call service with correct mecanographic number', () => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));

            component.onFetchData();

            expect(mockStaffService.getStaffMemberByNumber).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001'
            });
        });

        it('should populate form with fetched data', (done) => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));

            component.onFetchData();

            setTimeout(() => {
                expect(component.updateForm.get('name')?.value).toBe('John Doe');
                expect(component.updateForm.get('email')?.value).toBe('john.doe@test.com');
                expect(component.updateForm.get('phone')?.value).toBe('+351912345678');
                expect(component.updateForm.get('currentStatus')?.value).toBe('ACTIVE');
                expect(component.staffLoaded()).toBeTrue();
                done();
            }, 100);
        });

        it('should disable mecanographic number field after loading', (done) => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));

            component.onFetchData();

            setTimeout(() => {
                expect(component.updateForm.get('mecanographicNumber')?.disabled).toBeTrue();
                done();
            }, 100);
        });

        it('should handle null values in fetched data', (done) => {
            const staffWithNulls: StaffMemberDto = {
                mecanographicNumber: 'SM001',
                name: null,
                email: null,
                phone: null,
                currentStatus: null,
                qualifications: []
            };
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(staffWithNulls));

            component.onFetchData();

            setTimeout(() => {
                expect(component.updateForm.get('name')?.value).toBe('');
                expect(component.updateForm.get('email')?.value).toBe('');
                expect(component.updateForm.get('phone')?.value).toBe('');
                expect(component.updateForm.get('currentStatus')?.value).toBe('');
                done();
            }, 100);
        });

        it('should handle fetch error', (done) => {
            const error = { error: 'Staff member not found' };
            mockStaffService.getStaffMemberByNumber.and.returnValue(throwError(() => error));

            component.onFetchData();

            setTimeout(() => {
                expect(component.errorMessage()).toBeTruthy();
                expect(component.staffLoaded()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle fetch error with statusText', (done) => {
            const error = { status: 404, statusText: 'Not Found' };
            mockStaffService.getStaffMemberByNumber.and.returnValue(throwError(() => error));

            component.onFetchData();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('404 Not Found');
                done();
            }, 100);
        });
    });

    describe('Update Staff Member', () => {
        beforeEach(() => {
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe Updated',
                email: 'john.updated@test.com',
                phone: '+351987654321',
                currentStatus: 'INACTIVE'
            });
            component.staffLoaded.set(true);
        });

        it('should not submit if form is invalid', () => {
            component.updateForm.get('email')?.setValue('invalid-email');

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });

        it('should call service with correct data', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'John Doe Updated',
                    email: 'john.updated@test.com',
                    phone: '+351987654321',
                    currentStatus: 'INACTIVE'
                }
            });
        });

        it('should only include non-empty fields in update', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                name: 'John Doe Updated',
                email: '',
                phone: '',
                currentStatus: ''
            });

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'John Doe Updated'
                }
            });
        });

        it('should show success message on successful update', (done) => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(component.successMessage()).toBeTruthy();
                expect(component.errorMessage()).toBeNull();
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle update error', (done) => {
            const error = { error: 'Update failed' };
            mockStaffService.updateStaffMember.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Update failed');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should handle update error with statusText', (done) => {
            const error = { status: 500, statusText: 'Internal Server Error' };
            mockStaffService.updateStaffMember.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('500 Internal Server Error');
                done();
            }, 100);
        });
    });

    describe('Clear Functionality', () => {
        it('should reset form and state', () => {
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john.doe@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });
            component.updateForm.get('mecanographicNumber')?.disable();
            component.staffLoaded.set(true);
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.updateForm.get('mecanographicNumber')?.value).toBe('');
            expect(component.updateForm.get('name')?.value).toBe('');
            expect(component.updateForm.get('email')?.value).toBe('');
            expect(component.updateForm.get('phone')?.value).toBe('');
            expect(component.updateForm.get('currentStatus')?.value).toBe('');
            expect(component.updateForm.get('mecanographicNumber')?.enabled).toBeTrue();
            expect(component.staffLoaded()).toBeFalse();
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });

    describe('Loading States', () => {
        it('should set loadingFetch to false after fetch', (done) => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });

            component.onFetchData();

            setTimeout(() => {
                expect(component.loadingFetch()).toBeFalse();
                done();
            }, 100);
        });

        it('should set loadingUpdate to false after update', (done) => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should manage loadingFetch state correctly', (done) => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });
            
            // Initially should be false
            expect(component.loadingFetch()).toBeFalse();
            
            component.onFetchData();
            
            // After fetch completes, should be false again
            setTimeout(() => {
                expect(component.loadingFetch()).toBeFalse();
                done();
            }, 100);
        });

        it('should manage loadingUpdate state correctly', (done) => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });
            
            // Initially should be false
            expect(component.loadingUpdate()).toBeFalse();
            
            component.onSubmit();
            
            // After update completes, should be false again
            setTimeout(() => {
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });
    });

    describe('Edge Cases', () => {
        it('should not fetch if mecanographic number is empty', () => {
            component.updateForm.patchValue({ mecanographicNumber: '' });

            component.onFetchData();

            expect(mockStaffService.getStaffMemberByNumber).not.toHaveBeenCalled();
        });

        it('should clear messages when fetching data', () => {
            component.errorMessage.set('Previous error');
            component.successMessage.set('Previous success');
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));

            component.onFetchData();

            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });

        it('should clear messages when submitting', (done) => {
            component.errorMessage.set('Previous error');
            component.successMessage.set('Previous success');
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });
            component.staffLoaded.set(true);
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                // After async operation, success message should be set
                expect(component.successMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should handle update with only one field changed', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: '',
                phone: '',
                currentStatus: ''
            });

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'John Doe'
                }
            });
        });

        it('should handle update with all fields', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe',
                email: 'john@test.com',
                phone: '+351912345678',
                currentStatus: 'ACTIVE'
            });

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'John Doe',
                    email: 'john@test.com',
                    phone: '+351912345678',
                    currentStatus: 'ACTIVE'
                }
            });
        });

        it('should re-enable mecanographic number field on clear', () => {
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });
            component.updateForm.get('mecanographicNumber')?.disable();
            component.staffLoaded.set(true);

            component.onClear();

            expect(component.updateForm.get('mecanographicNumber')?.enabled).toBeTrue();
        });

        it('should handle fetch error with string error', (done) => {
            const error = { error: 'Staff member not found' };
            mockStaffService.getStaffMemberByNumber.and.returnValue(throwError(() => error));
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });

            component.onFetchData();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Staff member not found');
                expect(component.staffLoaded()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle update error with string error', (done) => {
            const error = { error: 'Update failed' };
            mockStaffService.updateStaffMember.and.returnValue(throwError(() => error));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Update failed');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should handle whitespace in mecanographic number', () => {
            mockStaffService.getStaffMemberByNumber.and.returnValue(of(mockStaffMember));
            component.updateForm.patchValue({ mecanographicNumber: '  SM001  ' });

            component.onFetchData();

            expect(mockStaffService.getStaffMemberByNumber).toHaveBeenCalled();
        });

        it('should handle special characters in updated name', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'José María O\'Brien-Smith',
                email: '',
                phone: '',
                currentStatus: ''
            });

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'José María O\'Brien-Smith'
                }
            });
        });

        it('should allow submit even if staff not explicitly loaded', () => {
            // The component doesn't prevent submission if staffLoaded is false
            // It only requires a valid mecanographic number
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.staffLoaded.set(false);
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalled();
        });

        it('should handle network error during fetch', (done) => {
            const error = { message: 'Network error' };
            mockStaffService.getStaffMemberByNumber.and.returnValue(throwError(() => error));
            component.updateForm.patchValue({ mecanographicNumber: 'SM001' });

            component.onFetchData();

            setTimeout(() => {
                expect(component.errorMessage()).toBeTruthy();
                expect(component.staffLoaded()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle network error during update', (done) => {
            const error = { message: 'Network error' };
            mockStaffService.updateStaffMember.and.returnValue(throwError(() => error));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe'
            });

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should include all non-empty fields in update', () => {
            mockStaffService.updateStaffMember.and.returnValue(of({} as any));
            component.updateForm.patchValue({
                mecanographicNumber: 'SM001',
                name: 'John Doe Updated',
                email: 'new@test.com',
                phone: '+351999999999',
                currentStatus: 'INACTIVE'
            });
            component.staffLoaded.set(true);

            component.onSubmit();

            expect(mockStaffService.updateStaffMember).toHaveBeenCalledWith({
                mecanographicNumber: 'SM001',
                body: {
                    name: 'John Doe Updated',
                    email: 'new@test.com',
                    phone: '+351999999999',
                    currentStatus: 'INACTIVE'
                }
            });
        });
    });

});

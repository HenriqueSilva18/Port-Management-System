/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { QualificationsCreate } from 'app/features/qualifications/create/qualifications-create';
import { QualificationsService } from 'app/core/services/qualifications.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('QualificationsCreate Component - Unit Tests', () => {
    let component: QualificationsCreate;
    let fixture: ComponentFixture<QualificationsCreate>;
    let mockQualificationsService: jasmine.SpyObj<QualificationsService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockQualificationsService = jasmine.createSpyObj('QualificationsService', ['createQualification']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [QualificationsCreate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: QualificationsService, useValue: mockQualificationsService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(QualificationsCreate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty values', () => {
            expect(component.createForm.get('code')?.value).toBe('');
            expect(component.createForm.get('name')?.value).toBe('');
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when form is empty', () => {
            expect(component.createForm.valid).toBeFalse();
        });

        it('should be valid when all required fields are correct', () => {
            component.createForm.patchValue({
                code: 'CRANE01',
                name: 'STS Crane Operator'
            });
            expect(component.createForm.valid).toBeTrue();
        });

        it('should validate code max length (50 chars)', () => {
            const longCode = 'A'.repeat(51);
            component.createForm.get('code')?.setValue(longCode);
            expect(component.createForm.get('code')?.hasError('maxlength')).toBeTrue();

            component.createForm.get('code')?.setValue('CRANE01');
            expect(component.createForm.get('code')?.hasError('maxlength')).toBeFalse();
        });

        it('should validate name max length (100 chars)', () => {
            const longName = 'A'.repeat(101);
            component.createForm.get('name')?.setValue(longName);
            expect(component.createForm.get('name')?.hasError('maxlength')).toBeTrue();

            component.createForm.get('name')?.setValue('STS Crane Operator');
            expect(component.createForm.get('name')?.hasError('maxlength')).toBeFalse();
        });
    });

    describe('Form Submission', () => {
        beforeEach(() => {
            component.createForm.patchValue({
                code: 'CRANE01',
                name: 'STS Crane Operator'
            });
        });

        it('should call service with correct data on valid submission', () => {
            mockQualificationsService.createQualification.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockQualificationsService.createQualification).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: { name: 'STS Crane Operator' }
                })
            );
        });

        it('should show success message on successful submission', (done) => {
            mockQualificationsService.createQualification.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(component.successMessage()).toBeTruthy();
                expect(component.errorMessage()).toBeNull();
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle error with Errors array', (done) => {
            const error = { error: { Errors: ['Code already exists'] } };
            mockQualificationsService.createQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Code already exists');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should handle error with Message property', (done) => {
            const error = { error: { Message: 'Name already exists' } };
            mockQualificationsService.createQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Name already exists');
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Unexpected error' };
            mockQualificationsService.createQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Unexpected error');
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.createForm.patchValue({ code: '', name: '' });

            component.onSubmit();

            expect(mockQualificationsService.createQualification).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should clear error and success messages on field focus', () => {
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onFieldFocus();

            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });

        it('should reset form on clear', () => {
            component.createForm.patchValue({
                code: 'CRANE01',
                name: 'STS Crane Operator'
            });
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.createForm.get('code')?.value).toBe('');
            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });
});
*/

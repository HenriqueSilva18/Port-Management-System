/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { QualificationsUpdate } from 'app/features/qualifications/update/qualifications-update';
import { QualificationsService } from 'app/core/services/qualifications.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('QualificationsUpdate Component - Unit Tests', () => {
    let component: QualificationsUpdate;
    let fixture: ComponentFixture<QualificationsUpdate>;
    let mockQualificationsService: jasmine.SpyObj<QualificationsService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockQualificationsService = jasmine.createSpyObj('QualificationsService', [
            'getQualifications',
            'updateQualification'
        ]);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [QualificationsUpdate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: QualificationsService, useValue: mockQualificationsService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(QualificationsUpdate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with qualification not loaded', () => {
            expect(component.qualificationLoaded()).toBeFalse();
        });
    });

    describe('Fetching Qualification Data', () => {
        it('should fetch qualification successfully', (done) => {
            const mockQualification = {
                code: 'CRANE01',
                name: 'STS Crane Operator'
            };
            mockQualificationsService.getQualifications.and.returnValue(of([mockQualification]));

            component.updateForm.get('code')?.setValue('CRANE01');
            component.onFetchData();

            setTimeout(() => {
                expect(component.qualificationLoaded()).toBeTrue();
                expect(component.updateForm.get('name')?.value).toBe('STS Crane Operator');
                expect(component.updateForm.get('code')?.disabled).toBeTrue();
                expect(component.loadingFetch()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle not found error during fetch', (done) => {
            mockQualificationsService.getQualifications.and.returnValue(of([]));

            component.updateForm.get('code')?.setValue('UNKNOWN');
            component.onFetchData();

            setTimeout(() => {
                expect(component.qualificationLoaded()).toBeFalse();
                expect(component.errorMessage()).toBe('error_fetching_qualification');
                done();
            }, 100);
        });

        it('should handle API error during fetch', (done) => {
            const error = { error: 'Fetch failed', status: 500, statusText: 'Internal Server Error' };
            mockQualificationsService.getQualifications.and.returnValue(throwError(() => error));

            component.updateForm.get('code')?.setValue('CRANE01');
            component.onFetchData();

            setTimeout(() => {
                expect(component.qualificationLoaded()).toBeFalse();
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should not fetch when code is invalid', () => {
            component.updateForm.get('code')?.setValue('');

            component.onFetchData();

            expect(mockQualificationsService.getQualifications).not.toHaveBeenCalled();
        });
    });

    describe('Updating Qualification', () => {
        beforeEach(() => {
            component.updateForm.patchValue({
                code: 'CRANE01',
                name: 'Advanced STS Crane Operator'
            });
            component.qualificationLoaded.set(true);
        });

        it('should submit update successfully', (done) => {
            mockQualificationsService.updateQualification.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(mockQualificationsService.updateQualification).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        code: 'CRANE01',
                        body: { name: 'Advanced STS Crane Operator' }
                    })
                );
                expect(component.successMessage()).toBe('success_updating_qualification');
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle errors during update', (done) => {
            const error = { error: 'Update failed' };
            mockQualificationsService.updateQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Update failed');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.updateForm.get('name')?.setValue('');

            component.onSubmit();

            expect(mockQualificationsService.updateQualification).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should clear form and reset state', () => {
            component.updateForm.patchValue({
                code: 'CRANE01',
                name: 'STS Crane Operator'
            });
            component.updateForm.get('code')?.disable();
            component.qualificationLoaded.set(true);
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.updateForm.get('code')?.value).toBe('');
            expect(component.updateForm.get('name')?.value).toBe('');
            expect(component.updateForm.get('code')?.enabled).toBeTrue();
            expect(component.qualificationLoaded()).toBeFalse();
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });

    describe('Error Message Processing', () => {
        beforeEach(() => {
            // Ensure form is valid for error processing tests
            component.updateForm.patchValue({
                code: 'CRANE01',
                name: 'STS Crane Operator'
            });
            component.qualificationLoaded.set(true);
        });

        it('should extract string error', (done) => {
            const error = { error: 'Direct error message' };
            mockQualificationsService.updateQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Direct error message');
                done();
            }, 100);
        });

        it('should extract status text error', (done) => {
            const error = { status: 404, statusText: 'Not Found' };
            mockQualificationsService.updateQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('404 Not Found');
                done();
            }, 100);
        });

        it('should use default translation key when no specific error', (done) => {
            const error = {};
            mockQualificationsService.updateQualification.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('error_updating');
                done();
            }, 100);
        });
    });
});
*/

/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { ResourcesCreate } from 'app/features/resources/create/resources-create';
import { ResourcesService } from 'app/core/services/resources.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('ResourcesCreate Component - Unit Tests', () => {
    let component: ResourcesCreate;
    let fixture: ComponentFixture<ResourcesCreate>;
    let mockResourcesService: jasmine.SpyObj<ResourcesService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockResourcesService = jasmine.createSpyObj('ResourcesService', ['createPhysicalResource']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [ResourcesCreate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: ResourcesService, useValue: mockResourcesService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ResourcesCreate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with default values', () => {
            expect(component.createForm.get('description')?.value).toBe('');
            expect(component.createForm.get('type')?.value).toBe('');
            expect(component.createForm.get('setupTimeMinutes')?.value).toBe(0);
            expect(component.qualifications.length).toBe(0);
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when required fields are empty', () => {
            expect(component.createForm.valid).toBeFalse();
        });

        it('should be valid when all required fields are correct', () => {
            component.createForm.patchValue({
                description: 'STS Crane 1',
                type: 'STS_CRANE',
                setupTimeMinutes: 30
            });
            expect(component.createForm.valid).toBeTrue();
        });

        it('should validate description max length (250 chars)', () => {
            const longDescription = 'A'.repeat(251);
            component.createForm.get('description')?.setValue(longDescription);
            expect(component.createForm.get('description')?.hasError('maxlength')).toBeTrue();

            component.createForm.get('description')?.setValue('STS Crane 1');
            expect(component.createForm.get('description')?.hasError('maxlength')).toBeFalse();
        });

        it('should validate setupTimeMinutes minimum value', () => {
            component.createForm.get('setupTimeMinutes')?.setValue(-1);
            expect(component.createForm.get('setupTimeMinutes')?.hasError('min')).toBeTrue();

            component.createForm.get('setupTimeMinutes')?.setValue(0);
            expect(component.createForm.get('setupTimeMinutes')?.hasError('min')).toBeFalse();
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
                description: 'STS Crane 1',
                type: 'STS_CRANE',
                containersPerHour: 40,
                assignedArea: 'AREA_A',
                status: 'ACTIVE',
                setupTimeMinutes: 30
            });
        });

        it('should call service with correct data on valid submission', () => {
            mockResourcesService.createPhysicalResource.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockResourcesService.createPhysicalResource).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        description: 'STS Crane 1',
                        type: 'STS_CRANE',
                        setupTimeMinutes: 30
                    })
                })
            );
        });

        it('should include qualifications in submission', () => {
            mockResourcesService.createPhysicalResource.and.returnValue(of({} as any));
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();

            component.onSubmit();

            expect(mockResourcesService.createPhysicalResource).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        requiredQualifications: ['CRANE_OPERATOR']
                    })
                })
            );
        });

        it('should show success message on successful submission', (done) => {
            mockResourcesService.createPhysicalResource.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(component.successMessage()).toBeTruthy();
                expect(component.errorMessage()).toBeNull();
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle error with error.error property', (done) => {
            const error = { error: { error: 'Resource code already exists' } };
            mockResourcesService.createPhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Resource code already exists');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Unexpected error' };
            mockResourcesService.createPhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Unexpected error');
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.createForm.patchValue({ description: '', type: '' });

            component.onSubmit();

            expect(mockResourcesService.createPhysicalResource).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should reset form on clear', () => {
            component.createForm.patchValue({
                description: 'STS Crane 1',
                type: 'STS_CRANE',
                setupTimeMinutes: 30
            });
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.createForm.get('description')?.value).toBe('');
            expect(component.createForm.get('type')?.value).toBe('');
            expect(component.createForm.get('setupTimeMinutes')?.value).toBe(0);
            expect(component.qualifications.length).toBe(0);
            expect(component.qualificationInput()).toBe('');
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });
});
*/

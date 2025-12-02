/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { ResourcesUpdate } from 'app/features/resources/update/resources-update';
import { ResourcesService } from 'app/core/services/resources.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('ResourcesUpdate Component - Unit Tests', () => {
    let component: ResourcesUpdate;
    let fixture: ComponentFixture<ResourcesUpdate>;
    let mockResourcesService: jasmine.SpyObj<ResourcesService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockResourcesService = jasmine.createSpyObj('ResourcesService', [
            'searchPhysicalResources',
            'updatePhysicalResource'
        ]);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [ResourcesUpdate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: ResourcesService, useValue: mockResourcesService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ResourcesUpdate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with resource not loaded', () => {
            expect(component.resourceLoaded()).toBeFalse();
        });
    });

    describe('Fetching Resource Data', () => {
        const mockResource = {
            code: 'RES001',
            description: 'STS Crane 1',
            type: 'STS_CRANE',
            containersPerHour: 40,
            assignedArea: 'AREA_A',
            status: 'ACTIVE',
            setupTimeMinutes: 30,
            requiredQualifications: ['CRANE_OPERATOR', 'TRUCK_DRIVER']
        };

        it('should fetch resource successfully', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of([mockResource]));

            component.updateForm.get('code')?.setValue('RES001');
            component.onFetchData();

            setTimeout(() => {
                expect(component.resourceLoaded()).toBeTrue();
                expect(component.updateForm.get('description')?.value).toBe('STS Crane 1');
                expect(component.updateForm.get('type')?.value).toBe('STS_CRANE');
                expect(component.qualifications.length).toBe(2);
                expect(component.updateForm.get('code')?.disabled).toBeTrue();
                expect(component.loadingFetch()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle not found error during fetch', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of([]));

            component.updateForm.get('code')?.setValue('UNKNOWN');
            component.onFetchData();

            setTimeout(() => {
                expect(component.resourceLoaded()).toBeFalse();
                expect(component.errorMessage()).toBe('resource_not_found');
                done();
            }, 100);
        });

        it('should handle API error during fetch', (done) => {
            const error = { error: { error: 'Fetch failed' } };
            mockResourcesService.searchPhysicalResources.and.returnValue(throwError(() => error));

            component.updateForm.get('code')?.setValue('RES001');
            component.onFetchData();

            setTimeout(() => {
                expect(component.resourceLoaded()).toBeFalse();
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should not fetch when code is invalid', () => {
            component.updateForm.get('code')?.setValue('');

            component.onFetchData();

            expect(mockResourcesService.searchPhysicalResources).not.toHaveBeenCalled();
        });

        it('should handle resource without qualifications', (done) => {
            const resourceWithoutQuals = { ...mockResource, requiredQualifications: null };
            mockResourcesService.searchPhysicalResources.and.returnValue(of([resourceWithoutQuals]));

            component.updateForm.get('code')?.setValue('RES001');
            component.onFetchData();

            setTimeout(() => {
                expect(component.qualifications.length).toBe(0);
                done();
            }, 100);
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

        it('should remove qualification from the list', () => {
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.qualificationInput.set('TRUCK_DRIVER');
            component.addQualification();

            component.removeQualification(0);

            expect(component.qualifications.length).toBe(1);
            expect(component.qualifications.at(0).value).toBe('TRUCK_DRIVER');
        });
    });

    describe('Updating Resource', () => {
        beforeEach(() => {
            component.updateForm.patchValue({
                code: 'RES001',
                description: 'Updated STS Crane 1',
                type: 'STS_CRANE',
                containersPerHour: 45,
                setupTimeMinutes: 25
            });
            component.resourceLoaded.set(true);
        });

        it('should submit update successfully', (done) => {
            mockResourcesService.updatePhysicalResource.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(mockResourcesService.updatePhysicalResource).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        code: 'RES001',
                        body: jasmine.objectContaining({
                            description: 'Updated STS Crane 1'
                        })
                    })
                );
                expect(component.successMessage()).toBe('success_updating_resource');
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should include qualifications in update', (done) => {
            mockResourcesService.updatePhysicalResource.and.returnValue(of({} as any));
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();

            component.onSubmit();

            setTimeout(() => {
                expect(mockResourcesService.updatePhysicalResource).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        body: jasmine.objectContaining({
                            requiredQualifications: ['CRANE_OPERATOR']
                        })
                    })
                );
                done();
            }, 100);
        });

        it('should handle errors during update', (done) => {
            const error = { error: { error: 'Update failed' } };
            mockResourcesService.updatePhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Update failed');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.updateForm.get('code')?.setValue('');

            component.onSubmit();

            expect(mockResourcesService.updatePhysicalResource).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should clear form and reset state', () => {
            component.updateForm.patchValue({
                code: 'RES001',
                description: 'STS Crane 1',
                type: 'STS_CRANE'
            });
            component.updateForm.get('code')?.disable();
            component.qualificationInput.set('CRANE_OPERATOR');
            component.addQualification();
            component.resourceLoaded.set(true);
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.updateForm.get('code')?.value).toBe('');
            expect(component.updateForm.get('description')?.value).toBe('');
            expect(component.updateForm.get('code')?.enabled).toBeTrue();
            expect(component.qualifications.length).toBe(0);
            expect(component.qualificationInput()).toBe('');
            expect(component.resourceLoaded()).toBeFalse();
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });

    describe('Error Message Processing', () => {
        beforeEach(() => {
            // Ensure form is valid for error processing tests
            component.updateForm.patchValue({
                code: 'RES001',
                description: 'STS Crane 1',
                type: 'STS_CRANE',
                setupTimeMinutes: 30
            });
            component.resourceLoaded.set(true);
        });

        it('should extract error.error property', (done) => {
            const error = { error: { error: 'Direct error message' } };
            mockResourcesService.updatePhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Direct error message');
                done();
            }, 100);
        });

        it('should extract string error', (done) => {
            const error = { error: 'String error message' };
            mockResourcesService.updatePhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('String error message');
                done();
            }, 100);
        });

        it('should extract status text error', (done) => {
            const error = { status: 404, statusText: 'Not Found' };
            mockResourcesService.updatePhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('404 Not Found');
                done();
            }, 100);
        });

        it('should use default translation key when no specific error', (done) => {
            const error = {};
            mockResourcesService.updatePhysicalResource.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('error_updating');
                done();
            }, 100);
        });
    });
});
*/

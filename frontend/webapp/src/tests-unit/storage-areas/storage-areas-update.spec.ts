import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StorageAreasUpdate } from 'app/features/storage-areas/update/storage-areas-update';
import { StorageAreasService } from 'app/core/services/storage-areas.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('StorageAreasUpdate Component - Unit Tests', () => {
    let component: StorageAreasUpdate;
    let fixture: ComponentFixture<StorageAreasUpdate>;
    let mockStorageAreasService: jasmine.SpyObj<StorageAreasService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStorageAreasService = jasmine.createSpyObj('StorageAreasService', [
            'getStorageAreaById',
            'updateStorageArea'
        ]);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StorageAreasUpdate, ReactiveFormsModule],
            providers: [
                provideHttpClient(),
                FormBuilder,
                { provide: StorageAreasService, useValue: mockStorageAreasService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(StorageAreasUpdate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with storage area not loaded', () => {
            expect(component.storageAreaLoaded()).toBeFalse();
        });
    });

    describe('Fetching Storage Area Data', () => {
        const mockStorageArea = {
            id: 'STO0000001',
            name: 'Yard 1',
            location: 'North Area',
            type: 'Yard',
            maximumCapacityTEUs: 1000,
            currentOccupancyTEUs: 500
        };

        it('should fetch storage area successfully', (done) => {
            mockStorageAreasService.getStorageAreaById.and.returnValue(of(mockStorageArea));

            component.updateForm.get('id')?.setValue('STO0000001');
            component.onFetchData();

            setTimeout(() => {
                expect(component.storageAreaLoaded()).toBeTrue();
                expect(component.updateForm.get('name')?.value).toBe('Yard 1');
                expect(component.updateForm.get('location')?.value).toBe('North Area');
                expect(component.updateForm.get('type')?.value).toBe('Yard');
                expect(component.updateForm.get('maximumCapacityTEUs')?.value).toBe(1000);
                expect(component.updateForm.get('currentOccupancyTEUs')?.value).toBe(500);
                expect(component.updateForm.get('id')?.disabled).toBeTrue();
                expect(component.loadingFetch()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle API error during fetch', (done) => {
            const error = { error: 'Storage area not found', status: 404, statusText: 'Not Found' };
            mockStorageAreasService.getStorageAreaById.and.returnValue(throwError(() => error));

            component.updateForm.get('id')?.setValue('UNKNOWN');
            component.onFetchData();

            setTimeout(() => {
                expect(component.storageAreaLoaded()).toBeFalse();
                expect(component.errorMessage()).toBeTruthy();
                done();
            }, 100);
        });

        it('should not fetch when id is invalid', () => {
            component.updateForm.get('id')?.setValue('');

            component.onFetchData();

            expect(mockStorageAreasService.getStorageAreaById).not.toHaveBeenCalled();
        });
    });

    describe('Updating Storage Area', () => {
        beforeEach(() => {
            component.updateForm.patchValue({
                id: 'STO0000001',
                name: 'Updated Yard 1',
                location: 'North Area Updated',
                type: 'Yard',
                maximumCapacityTEUs: 1200,
                currentOccupancyTEUs: 600
            });
            component.storageAreaLoaded.set(true);
        });

        it('should submit update successfully', (done) => {
            mockStorageAreasService.updateStorageArea.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(mockStorageAreasService.updateStorageArea).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        id: 'STO0000001',
                        body: jasmine.objectContaining({
                            name: 'Updated Yard 1',
                            location: 'North Area Updated'
                        })
                    })
                );
                expect(component.successMessage()).toBe('success_updating_storage_area');
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle errors during update', (done) => {
            const error = { error: 'Update failed' };
            mockStorageAreasService.updateStorageArea.and.returnValue(throwError(() => error));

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

            expect(mockStorageAreasService.updateStorageArea).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should clear form and reset state', () => {
            component.updateForm.patchValue({
                id: 'STO0000001',
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 500
            });
            component.updateForm.get('id')?.disable();
            component.storageAreaLoaded.set(true);
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.updateForm.get('id')?.value).toBe('');
            expect(component.updateForm.get('name')?.value).toBe('');
            expect(component.updateForm.get('location')?.value).toBe('');
            expect(component.updateForm.get('id')?.enabled).toBeTrue();
            expect(component.storageAreaLoaded()).toBeFalse();
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });

    describe('Error Message Processing', () => {
        beforeEach(() => {
            // Ensure form is valid for error processing tests
            component.updateForm.patchValue({
                id: 'STO0000001',
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 500
            });
            component.storageAreaLoaded.set(true);
        });

        it('should extract string error', (done) => {
            const error = { error: 'Direct error message' };
            mockStorageAreasService.updateStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Direct error message');
                done();
            }, 100);
        });

        it('should extract status text error', (done) => {
            const error = { status: 404, statusText: 'Not Found' };
            mockStorageAreasService.updateStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('404 Not Found');
                done();
            }, 100);
        });

        it('should use default translation key when no specific error', (done) => {
            const error = {};
            mockStorageAreasService.updateStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('error_updating');
                done();
            }, 100);
        });
    });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StorageAreasCreate } from 'app/features/storage-areas/create/storage-areas-create';
import { StorageAreasService } from 'app/core/services/storage-areas.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('StorageAreasCreate Component - Unit Tests', () => {
    let component: StorageAreasCreate;
    let fixture: ComponentFixture<StorageAreasCreate>;
    let mockStorageAreasService: jasmine.SpyObj<StorageAreasService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStorageAreasService = jasmine.createSpyObj('StorageAreasService', ['createStorageArea']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StorageAreasCreate, ReactiveFormsModule],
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

        fixture = TestBed.createComponent(StorageAreasCreate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty/default values', () => {
            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.createForm.get('location')?.value).toBe('');
            expect(component.createForm.get('type')?.value).toBe('');
            expect(component.createForm.get('maximumCapacityTEUs')?.value).toBe(0);
            expect(component.createForm.get('currentOccupancyTEUs')?.value).toBe(0);
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when form is empty', () => {
            expect(component.createForm.valid).toBeFalse();
        });

        it('should be valid when all required fields are correct', () => {
            component.createForm.patchValue({
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 0
            });
            expect(component.createForm.valid).toBeTrue();
        });

        it('should validate minimum values for capacity', () => {
            component.createForm.get('maximumCapacityTEUs')?.setValue(0);
            expect(component.createForm.get('maximumCapacityTEUs')?.hasError('min')).toBeTrue();

            component.createForm.get('maximumCapacityTEUs')?.setValue(100);
            expect(component.createForm.get('maximumCapacityTEUs')?.hasError('min')).toBeFalse();
        });

        it('should validate minimum value for occupancy', () => {
            component.createForm.get('currentOccupancyTEUs')?.setValue(-1);
            expect(component.createForm.get('currentOccupancyTEUs')?.hasError('min')).toBeTrue();

            component.createForm.get('currentOccupancyTEUs')?.setValue(0);
            expect(component.createForm.get('currentOccupancyTEUs')?.hasError('min')).toBeFalse();
        });
    });

    describe('Form Submission', () => {
        beforeEach(() => {
            component.createForm.patchValue({
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 0
            });
        });

        it('should call service with correct data on valid submission', () => {
            mockStorageAreasService.createStorageArea.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockStorageAreasService.createStorageArea).toHaveBeenCalledWith(
                jasmine.objectContaining({
                    body: jasmine.objectContaining({
                        name: 'Yard 1',
                        location: 'North Area',
                        type: 'Yard'
                    })
                })
            );
        });

        it('should show success message on successful submission', (done) => {
            mockStorageAreasService.createStorageArea.and.returnValue(of({} as any));

            component.onSubmit();

            setTimeout(() => {
                expect(component.successMessage()).toBeTruthy();
                expect(component.errorMessage()).toBeNull();
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle error with Errors array', (done) => {
            const error = { error: { Errors: ['Occupancy exceeds capacity'] } };
            mockStorageAreasService.createStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Occupancy exceeds capacity');
                done();
            }, 100);
        });

        it('should handle error with Message property', (done) => {
            const error = { error: { Message: 'Invalid storage area type' } };
            mockStorageAreasService.createStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Invalid storage area type');
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Unexpected error' };
            mockStorageAreasService.createStorageArea.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Unexpected error');
                done();
            }, 100);
        });

        it('should not submit when form is invalid', () => {
            component.createForm.patchValue({ name: '', location: '' });

            component.onSubmit();

            expect(mockStorageAreasService.createStorageArea).not.toHaveBeenCalled();
            expect(component.errorMessage()).toBe('form_invalid');
        });
    });

    describe('Form Actions', () => {
        it('should reset form on clear', () => {
            component.createForm.patchValue({
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 500
            });
            component.errorMessage.set('Some error');
            component.successMessage.set('Some success');

            component.onClear();

            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.createForm.get('location')?.value).toBe('');
            expect(component.createForm.get('type')?.value).toBe('');
            expect(component.createForm.get('maximumCapacityTEUs')?.value).toBe(0);
            expect(component.createForm.get('currentOccupancyTEUs')?.value).toBe(0);
            expect(component.errorMessage()).toBeNull();
            expect(component.successMessage()).toBeNull();
        });
    });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { DocksUpdate } from 'app/features/docks/update/docks-update';
import { GetDockByIdUseCase } from '@app/application/use-cases/dock/get-dock-by-id.use-case';
import { UpdateDockUseCase } from '@app/application/use-cases/dock/update-dock.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { NotFoundError } from '@app/domain/errors/not-found.error';
import { ApiConfiguration } from 'app/api/api-configuration';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

describe('DocksUpdate Component - Unit Tests', () => {
    let component: DocksUpdate;
    let fixture: ComponentFixture<DocksUpdate>;
    let mockGetByIdUseCase: jasmine.SpyObj<GetDockByIdUseCase>;
    let mockUpdateUseCase: jasmine.SpyObj<UpdateDockUseCase>;
    let mockListVesselTypesUseCase: jasmine.SpyObj<ListVesselTypesUseCase>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockGetByIdUseCase = jasmine.createSpyObj('GetDockByIdUseCase', ['execute']);
        mockUpdateUseCase = jasmine.createSpyObj('UpdateDockUseCase', ['execute']);
        mockListVesselTypesUseCase = jasmine.createSpyObj('ListVesselTypesUseCase', ['execute']);

        mockListVesselTypesUseCase.execute.and.returnValue(of([]));

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [DocksUpdate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: GetDockByIdUseCase, useValue: mockGetByIdUseCase },
                { provide: UpdateDockUseCase, useValue: mockUpdateUseCase },
                { provide: ListVesselTypesUseCase, useValue: mockListVesselTypesUseCase },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(DocksUpdate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Fetching Data', () => {
        it('should fetch dock details successfully', (done) => {
            const mockDock = new Dock(
                'DCK-001',
                'Dock 1',
                'Port A',
                new Coordinates(10, 20, 30),
                new Dimensions(100, 20, 10),
                []
            );
            mockGetByIdUseCase.execute.and.returnValue(of(mockDock));

            component.updateForm.get('id')?.setValue('DCK-001');
            component.onFetchData();

            setTimeout(() => {
                expect(component.dockLoaded()).toBeTrue();
                expect(component.updateForm.get('name')?.value).toBe('Dock 1');
                expect(component.updateForm.get('id')?.disabled).toBeTrue();
                expect(component.currentCoordinates).toBe(mockDock.coordinates);
                done();
            }, 100);
        });

        it('should handle not found error during fetch', (done) => {
            mockGetByIdUseCase.execute.and.returnValue(throwError(() => new NotFoundError('Dock not found')));

            component.updateForm.get('id')?.setValue('UNKNOWN');
            component.onFetchData();

            setTimeout(() => {
                expect(component.dockLoaded()).toBeFalse();
                expect(component.errorMessage()).toContain('Dock not found');
                done();
            }, 100);
        });
    });

    describe('Updating Data', () => {
        beforeEach(() => {
            component.updateForm.patchValue({
                id: 'DCK-001',
                name: 'Dock 1 Updated',
                location: 'Port A',
                width: 100,
                height: 20,
                depth: 10,
                allowedVesselTypeNames: ['Type A']
            });
            component.dockLoaded.set(true);
            component.currentCoordinates = new Coordinates(10, 20, 30);

            // Mock vessel types list
            component.vesselTypesList.set([
                new VesselType('1', 'Type A', 'Desc', 100, 10, 5, 5)
            ]);
        });

        it('should submit update successfully', (done) => {
            const mockDockResponse = new Dock(
                'DCK-001',
                'Dock 1 Updated',
                'Port A',
                new Coordinates(10, 20, 30),
                new Dimensions(100, 20, 10),
                []
            );
            mockUpdateUseCase.execute.and.returnValue(of(mockDockResponse));

            component.onSubmit();

            setTimeout(() => {
                expect(mockUpdateUseCase.execute).toHaveBeenCalledWith(jasmine.objectContaining({
                    id: 'DCK-001',
                    name: 'Dock 1 Updated'
                }));
                expect(component.successMessage()).toBeTruthy();
                expect(component.loadingUpdate()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle errors during update', (done) => {
            const error = { error: 'Update failed' };
            mockUpdateUseCase.execute.and.returnValue(throwError(() => error));

            component.onSubmit();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Update failed');
                expect(component.successMessage()).toBeNull();
                done();
            }, 100);
        });
    });
});

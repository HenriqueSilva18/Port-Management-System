import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { DocksSearch } from 'app/features/docks/search/docks-search';
import { ListDocksUseCase } from '@app/application/use-cases/dock/list-docks.use-case';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('DocksSearch Component - Unit Tests', () => {
    let component: DocksSearch;
    let fixture: ComponentFixture<DocksSearch>;
    let mockListDocksUseCase: jasmine.SpyObj<ListDocksUseCase>;
    let mockListVesselTypesUseCase: jasmine.SpyObj<ListVesselTypesUseCase>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockListDocksUseCase = jasmine.createSpyObj('ListDocksUseCase', ['execute']);
        mockListVesselTypesUseCase = jasmine.createSpyObj('ListVesselTypesUseCase', ['execute']);
        mockListVesselTypesUseCase.execute.and.returnValue(of([]));

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [DocksSearch, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: ListDocksUseCase, useValue: mockListDocksUseCase },
                { provide: ListVesselTypesUseCase, useValue: mockListVesselTypesUseCase },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(DocksSearch);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with empty list', () => {
            expect(component.results()).toEqual([]);
            expect(component.loading()).toBeFalse();
        });
    });

    describe('Fetching Data', () => {
        it('should fetch docks successfully', (done) => {
            const mockDocks = [
                new Dock('DCK-001', 'Dock 1', 'Port A', new Coordinates(0, 0, 0), new Dimensions(10, 10, 10), []),
                new Dock('DCK-002', 'Dock 2', 'Port B', new Coordinates(0, 0, 0), new Dimensions(10, 10, 10), [])
            ];
            mockListDocksUseCase.execute.and.returnValue(of(mockDocks));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual(mockDocks);
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle error during fetch', (done) => {
            const error = { error: 'Fetch failed' };
            mockListDocksUseCase.execute.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                expect(component.errorMessage()).toContain('dock_search_error');
                done();
            }, 100);
        });
    });
});

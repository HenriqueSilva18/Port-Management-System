import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StorageAreasSearch } from 'app/features/storage-areas/search/storage-areas-search';
import { StorageAreasService } from 'app/core/services/storage-areas.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('StorageAreasSearch Component - Unit Tests', () => {
    let component: StorageAreasSearch;
    let fixture: ComponentFixture<StorageAreasSearch>;
    let mockStorageAreasService: jasmine.SpyObj<StorageAreasService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStorageAreasService = jasmine.createSpyObj('StorageAreasService', ['getAllStorageAreas']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StorageAreasSearch, ReactiveFormsModule],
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

        fixture = TestBed.createComponent(StorageAreasSearch);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with empty results', () => {
            expect(component.results()).toEqual([]);
            expect(component.loading()).toBeFalse();
        });

        it('should have correct displayed columns', () => {
            expect(component.displayedColumns).toEqual([
                'id',
                'name',
                'location',
                'type',
                'maximumCapacityTEUs',
                'currentOccupancyTEUs'
            ]);
        });
    });

    describe('Searching Storage Areas', () => {
        const mockStorageAreas = [
            {
                id: 'STO0000001',
                name: 'Yard 1',
                location: 'North Area',
                type: 'Yard',
                maximumCapacityTEUs: 1000,
                currentOccupancyTEUs: 500
            },
            {
                id: 'STO0000002',
                name: 'Warehouse A',
                location: 'South Area',
                type: 'Warehouse',
                maximumCapacityTEUs: 500,
                currentOccupancyTEUs: 200
            }
        ];

        it('should fetch all storage areas when no filters', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual(mockStorageAreas);
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should filter by name', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.searchForm.patchValue({ nameFilter: 'Yard' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].name).toBe('Yard 1');
                done();
            }, 100);
        });

        it('should filter by location', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.searchForm.patchValue({ locationFilter: 'South' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].location).toBe('South Area');
                done();
            }, 100);
        });

        it('should filter by combined filters', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.searchForm.patchValue({
                nameFilter: 'Yard',
                locationFilter: 'North'
            });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].name).toBe('Yard 1');
                expect(results[0].location).toBe('North Area');
                done();
            }, 100);
        });

        it('should return empty results when no match', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.searchForm.patchValue({ nameFilter: 'NonExistent' });
            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                done();
            }, 100);
        });

        it('should handle API errors', (done) => {
            const error = { error: 'Connection error' };
            mockStorageAreasService.getAllStorageAreas.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                done();
            }, 100);
        });

        it('should be case insensitive in filters', (done) => {
            mockStorageAreasService.getAllStorageAreas.and.returnValue(of(mockStorageAreas));

            component.searchForm.patchValue({ nameFilter: 'YARD' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].name).toBe('Yard 1');
                done();
            }, 100);
        });
    });

    describe('Form Actions', () => {
        it('should clear form and results', () => {
            component.searchForm.patchValue({
                nameFilter: 'Yard',
                locationFilter: 'North'
            });
            component.results.set([
                {
                    id: 'STO0000001',
                    name: 'Yard 1',
                    location: 'North Area',
                    type: 'Yard',
                    maximumCapacityTEUs: 1000,
                    currentOccupancyTEUs: 500
                }
            ]);

            component.onClear();

            expect(component.searchForm.get('nameFilter')?.value).toBeNull();
            expect(component.searchForm.get('locationFilter')?.value).toBeNull();
            expect(component.results()).toEqual([]);
        });
    });
});

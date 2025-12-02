/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { ResourcesSearch } from 'app/features/resources/search/resources-search';
import { ResourcesService } from 'app/core/services/resources.service';
import { QualificationsService } from 'app/core/services/qualifications.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('ResourcesSearch Component - Unit Tests', () => {
    let component: ResourcesSearch;
    let fixture: ComponentFixture<ResourcesSearch>;
    let mockResourcesService: jasmine.SpyObj<ResourcesService>;
    let mockQualificationsService: jasmine.SpyObj<QualificationsService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockResourcesService = jasmine.createSpyObj('ResourcesService', ['searchPhysicalResources']);
        mockQualificationsService = jasmine.createSpyObj('QualificationsService', ['getQualifications']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [ResourcesSearch, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: ResourcesService, useValue: mockResourcesService },
                { provide: QualificationsService, useValue: mockQualificationsService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ResourcesSearch);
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
                'code',
                'description',
                'type',
                'status',
                'assignedArea',
                'requiredQualifications',
                'setupTime',
                'operationalWindows'
            ]);
        });
    });

    describe('Searching Resources', () => {
        const mockQualifications = [
            { code: 'CRANE_OP', name: 'Crane Operator' },
            { code: 'TRUCK_DR', name: 'Truck Driver' }
        ];

        const mockResources = [
            {
                code: 'RES001',
                description: 'STS Crane 1',
                type: 'STS_CRANE',
                status: 'ACTIVE',
                assignedArea: 'AREA_A',
                requiredStaff: { 'CRANE_OP': 2 },
                setupTimeFormatted: '30 min',
                operationalWindows: []
            }
        ];

        beforeEach(() => {
            mockQualificationsService.getQualifications.and.returnValue(of(mockQualifications));
        });

        it('should fetch all resources when no filters', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.onSearch();

            setTimeout(() => {
                expect(component.results().length).toBe(1);
                expect(component.loading()).toBeFalse();
                expect(component.errorMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should search with code filter', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.searchForm.patchValue({ codeFilter: 'RES001' });
            component.onSearch();

            setTimeout(() => {
                expect(mockResourcesService.searchPhysicalResources).toHaveBeenCalledWith(
                    jasmine.objectContaining({ code: 'RES001' })
                );
                expect(component.results().length).toBe(1);
                done();
            }, 100);
        });

        it('should search with description filter', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.searchForm.patchValue({ descriptionFilter: 'Crane' });
            component.onSearch();

            setTimeout(() => {
                expect(mockResourcesService.searchPhysicalResources).toHaveBeenCalledWith(
                    jasmine.objectContaining({ description: 'Crane' })
                );
                done();
            }, 100);
        });

        it('should normalize type filter from Portuguese', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.searchForm.patchValue({ typeFilter: 'Grua STS' });
            component.onSearch();

            setTimeout(() => {
                expect(mockResourcesService.searchPhysicalResources).toHaveBeenCalledWith(
                    jasmine.objectContaining({ type: 'STS_CRANE' })
                );
                done();
            }, 100);
        });

        it('should normalize status filter from Portuguese', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.searchForm.patchValue({ statusFilter: 'Ativo' });
            component.onSearch();

            setTimeout(() => {
                expect(mockResourcesService.searchPhysicalResources).toHaveBeenCalledWith(
                    jasmine.objectContaining({ status: 'ACTIVE' })
                );
                done();
            }, 100);
        });

        it('should transform requiredStaff to requiredQualifications', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of(mockResources));

            component.onSearch();

            setTimeout(() => {
                const result = component.results()[0];
                expect(result.requiredQualifications).toBeDefined();
                expect(result.requiredQualifications.length).toBe(1);
                expect(result.requiredQualifications[0].qualificationCode).toBe('CRANE_OP');
                expect(result.requiredQualifications[0].qualificationName).toBe('Crane Operator');
                expect(result.requiredQualifications[0].requiredCount).toBe(2);
                done();
            }, 100);
        });

        it('should show message when no results found', (done) => {
            mockResourcesService.searchPhysicalResources.and.returnValue(of([]));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should handle connection error (status 0)', (done) => {
            const error = { status: 0 };
            mockResourcesService.searchPhysicalResources.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('connection_error');
                done();
            }, 100);
        });

        it('should handle not found error (status 404)', (done) => {
            const error = { status: 404 };
            mockResourcesService.searchPhysicalResources.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should handle bad request with Errors array (status 400)', (done) => {
            const error = { status: 400, error: { Errors: ['Invalid type'] } };
            mockResourcesService.searchPhysicalResources.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Invalid type');
                done();
            }, 100);
        });

        it('should handle server error (status 500)', (done) => {
            const error = { status: 500 };
            mockResourcesService.searchPhysicalResources.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('server_error');
                done();
            }, 100);
        });
    });

    describe('Helper Methods', () => {
        it('should format required qualifications', () => {
            const resource = {
                requiredQualifications: [
                    { qualificationName: 'Crane Operator', requiredCount: 2 },
                    { qualificationName: 'Truck Driver', requiredCount: 1 }
                ]
            };

            const result = component.getRequiredQualifications(resource);

            expect(result).toBe('Crane Operator (×2), Truck Driver (×1)');
        });

        it('should return dash when no qualifications', () => {
            const resource = { requiredQualifications: [] };

            const result = component.getRequiredQualifications(resource);

            expect(result).toBe('-');
        });

        it('should format setup time', () => {
            const resource = { setupTimeFormatted: '30 min' };

            const result = component.getSetupTime(resource);

            expect(result).toBe('30 min');
        });

        it('should format operational windows', () => {
            const resource = {
                operationalWindows: [
                    { day: 'MONDAY', startTime: '08:00', endTime: '17:00' },
                    { day: 'TUESDAY', startTime: '08:00', endTime: '17:00' }
                ]
            };

            const result = component.getOperationalWindows(resource);

            expect(result).toContain('08:00-17:00');
        });
    });

    describe('Form Actions', () => {
        it('should clear form and results', () => {
            component.searchForm.patchValue({
                codeFilter: 'RES001',
                descriptionFilter: 'Crane',
                typeFilter: 'STS_CRANE',
                statusFilter: 'ACTIVE'
            });
            component.results.set([{ code: 'RES001' }]);
            component.errorMessage.set('Some error');

            component.onClear();

            expect(component.searchForm.get('codeFilter')?.value).toBeNull();
            expect(component.searchForm.get('descriptionFilter')?.value).toBeNull();
            expect(component.searchForm.get('typeFilter')?.value).toBeNull();
            expect(component.searchForm.get('statusFilter')?.value).toBeNull();
            expect(component.results()).toEqual([]);
            expect(component.errorMessage()).toBeNull();
        });
    });
});
*/

/*import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { QualificationsSearch } from 'app/features/qualifications/search/qualifications-search';
import { QualificationsService } from 'app/core/services/qualifications.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';

describe('QualificationsSearch Component - Unit Tests', () => {
    let component: QualificationsSearch;
    let fixture: ComponentFixture<QualificationsSearch>;
    let mockQualificationsService: jasmine.SpyObj<QualificationsService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockQualificationsService = jasmine.createSpyObj('QualificationsService', ['getQualifications']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [QualificationsSearch, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: QualificationsService, useValue: mockQualificationsService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(QualificationsSearch);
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
            expect(component.displayedColumns).toEqual(['code', 'name']);
        });
    });

    describe('Searching Qualifications', () => {
        it('should fetch all qualifications when no filters', (done) => {
            const mockQualifications = [
                { code: 'CRANE01', name: 'STS Crane Operator' },
                { code: 'TRUCK01', name: 'Truck Driver' }
            ];
            mockQualificationsService.getQualifications.and.returnValue(of(mockQualifications));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual(mockQualifications);
                expect(component.loading()).toBeFalse();
                expect(component.errorMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should search with code filter', (done) => {
            const mockQualifications = [
                { code: 'CRANE01', name: 'STS Crane Operator' }
            ];
            mockQualificationsService.getQualifications.and.returnValue(of(mockQualifications));

            component.searchForm.patchValue({ codeFilter: 'CRANE' });
            component.onSearch();

            setTimeout(() => {
                expect(mockQualificationsService.getQualifications).toHaveBeenCalledWith(
                    jasmine.objectContaining({ code: 'CRANE' })
                );
                expect(component.results()).toEqual(mockQualifications);
                done();
            }, 100);
        });

        it('should search with name filter', (done) => {
            const mockQualifications = [
                { code: 'CRANE01', name: 'STS Crane Operator' }
            ];
            mockQualificationsService.getQualifications.and.returnValue(of(mockQualifications));

            component.searchForm.patchValue({ nameFilter: 'Operator' });
            component.onSearch();

            setTimeout(() => {
                expect(mockQualificationsService.getQualifications).toHaveBeenCalledWith(
                    jasmine.objectContaining({ name: 'Operator' })
                );
                expect(component.results()).toEqual(mockQualifications);
                done();
            }, 100);
        });

        it('should search with combined filters', (done) => {
            const mockQualifications = [
                { code: 'CRANE01', name: 'STS Crane Operator' }
            ];
            mockQualificationsService.getQualifications.and.returnValue(of(mockQualifications));

            component.searchForm.patchValue({
                codeFilter: 'CRANE',
                nameFilter: 'STS'
            });
            component.onSearch();

            setTimeout(() => {
                expect(mockQualificationsService.getQualifications).toHaveBeenCalledWith(
                    jasmine.objectContaining({
                        code: 'CRANE',
                        name: 'STS'
                    })
                );
                expect(component.results()).toEqual(mockQualifications);
                done();
            }, 100);
        });

        it('should show message when no results found', (done) => {
            mockQualificationsService.getQualifications.and.returnValue(of([]));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should handle error with Errors array', (done) => {
            const error = { error: { Errors: ['Search failed'] } };
            mockQualificationsService.getQualifications.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Search failed');
                expect(component.results()).toEqual([]);
                done();
            }, 100);
        });

        it('should handle error with Message property', (done) => {
            const error = { error: { Message: 'Invalid search parameters' } };
            mockQualificationsService.getQualifications.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Invalid search parameters');
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Connection error' };
            mockQualificationsService.getQualifications.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Connection error');
                done();
            }, 100);
        });

        it('should handle error with message property', (done) => {
            const error = { message: 'Network error' };
            mockQualificationsService.getQualifications.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Network error');
                done();
            }, 100);
        });
    });

    describe('Form Actions', () => {
        it('should clear form and results', () => {
            component.searchForm.patchValue({
                codeFilter: 'CRANE',
                nameFilter: 'Operator'
            });
            component.results.set([{ code: 'CRANE01', name: 'STS Crane Operator' }]);
            component.errorMessage.set('Some error');

            component.onClear();

            expect(component.searchForm.get('codeFilter')?.value).toBeNull();
            expect(component.searchForm.get('nameFilter')?.value).toBeNull();
            expect(component.results()).toEqual([]);
            expect(component.errorMessage()).toBeNull();
        });
    });
});
*/

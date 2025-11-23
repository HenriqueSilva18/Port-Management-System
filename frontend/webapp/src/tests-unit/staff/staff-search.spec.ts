import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { StaffSearch } from 'app/features/staff/search/staff-search';
import { StaffService } from 'app/core/services/staff.service';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ApiConfiguration } from 'app/api/api-configuration';
import { StaffMemberDto } from 'app/api/models/staff-member-dto';

describe('StaffSearch Component - Unit Tests', () => {
    let component: StaffSearch;
    let fixture: ComponentFixture<StaffSearch>;
    let mockStaffService: jasmine.SpyObj<StaffService>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    const mockStaffMembers: StaffMemberDto[] = [
        {
            mecanographicNumber: 'SM001',
            name: 'John Doe',
            email: 'john.doe@test.com',
            phone: '+351912345678',
            currentStatus: 'ACTIVE',
            qualifications: []
        },
        {
            mecanographicNumber: 'SM002',
            name: 'Jane Smith',
            email: 'jane.smith@test.com',
            phone: '+351987654321',
            currentStatus: 'INACTIVE',
            qualifications: []
        }
    ];

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockStaffService = jasmine.createSpyObj('StaffService', ['getStaffMembers']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [StaffSearch, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: StaffService, useValue: mockStaffService },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(StaffSearch);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty values', () => {
            expect(component.searchForm.get('numberFilter')?.value).toBe('');
            expect(component.searchForm.get('nameFilter')?.value).toBe('');
            expect(component.searchForm.get('statusFilter')?.value).toBe('');
        });

        it('should initialize results as empty array', () => {
            expect(component.results()).toEqual([]);
        });

        it('should have correct displayed columns', () => {
            expect(component.displayedColumns).toEqual([
                'mecanographicNumber',
                'name',
                'email',
                'phone',
                'currentStatus'
            ]);
        });
    });

    describe('Search Functionality', () => {
        it('should call service with no filters when form is empty', () => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: undefined,
                name: undefined,
                status: undefined
            });
        });

        it('should call service with number filter', () => {
            mockStaffService.getStaffMembers.and.returnValue(of([mockStaffMembers[0]]));
            component.searchForm.patchValue({ numberFilter: 'SM001' });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: 'SM001',
                name: undefined,
                status: undefined
            });
        });

        it('should call service with name filter', () => {
            mockStaffService.getStaffMembers.and.returnValue(of([mockStaffMembers[0]]));
            component.searchForm.patchValue({ nameFilter: 'John' });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: undefined,
                name: 'John',
                status: undefined
            });
        });

        it('should call service with status filter', () => {
            mockStaffService.getStaffMembers.and.returnValue(of([mockStaffMembers[0]]));
            component.searchForm.patchValue({ statusFilter: 'ACTIVE' });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: undefined,
                name: undefined,
                status: 'ACTIVE'
            });
        });

        it('should call service with multiple filters', () => {
            mockStaffService.getStaffMembers.and.returnValue(of([mockStaffMembers[0]]));
            component.searchForm.patchValue({
                numberFilter: 'SM001',
                nameFilter: 'John',
                statusFilter: 'ACTIVE'
            });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: 'SM001',
                name: 'John',
                status: 'ACTIVE'
            });
        });

        it('should display results on successful search', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual(mockStaffMembers);
                expect(component.loading()).toBeFalse();
                expect(component.errorMessage()).toBeNull();
                done();
            }, 100);
        });

        it('should show message when no results found', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of([]));

            component.onSearch();

            setTimeout(() => {
                expect(component.results()).toEqual([]);
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should handle error with Errors array', (done) => {
            const error = { error: { Errors: ['Search failed'] } };
            mockStaffService.getStaffMembers.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Search failed');
                expect(component.results()).toEqual([]);
                done();
            }, 100);
        });

        it('should handle error with Message property', (done) => {
            const error = { error: { Message: 'Database connection failed' } };
            mockStaffService.getStaffMembers.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Database connection failed');
                done();
            }, 100);
        });

        it('should handle generic string error', (done) => {
            const error = { error: 'Unexpected error' };
            mockStaffService.getStaffMembers.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Unexpected error');
                done();
            }, 100);
        });

        it('should handle error with message property', (done) => {
            const error = { message: 'Network error' };
            mockStaffService.getStaffMembers.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('Network error');
                done();
            }, 100);
        });
    });

    describe('Clear Functionality', () => {
        it('should reset form and clear results', () => {
            component.searchForm.patchValue({
                numberFilter: 'SM001',
                nameFilter: 'John',
                statusFilter: 'ACTIVE'
            });
            component.results.set(mockStaffMembers);
            component.errorMessage.set('Some error');

            component.onClear();

            expect(component.searchForm.get('numberFilter')?.value).toBeNull();
            expect(component.searchForm.get('nameFilter')?.value).toBeNull();
            expect(component.searchForm.get('statusFilter')?.value).toBeNull();
            expect(component.results()).toEqual([]);
            expect(component.errorMessage()).toBeNull();
        });
    });

    describe('Loading State', () => {
        it('should set loading to false after successful search', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));

            component.onSearch();

            setTimeout(() => {
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should set loading to false after error', (done) => {
            const error = { error: 'Error' };
            mockStaffService.getStaffMembers.and.returnValue(throwError(() => error));

            component.onSearch();

            setTimeout(() => {
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should manage loading state correctly', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));
            
            // Initially should be false
            expect(component.loading()).toBeFalse();
            
            component.onSearch();
            
            // After search completes, should be false again
            setTimeout(() => {
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });
    });

    describe('Edge Cases', () => {
        it('should clear results before new search', () => {
            component.results.set(mockStaffMembers);
            mockStaffService.getStaffMembers.and.returnValue(of([]));

            component.onSearch();

            expect(component.results()).toEqual([]);
        });

        it('should clear error message before new search', () => {
            component.errorMessage.set('Previous error');
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));

            component.onSearch();

            expect(component.errorMessage()).toBeNull();
        });

        it('should handle null response', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of(null as any));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should preserve form values after search', (done) => {
            component.searchForm.patchValue({
                numberFilter: 'SM001',
                nameFilter: 'John',
                statusFilter: 'ACTIVE'
            });
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));

            component.onSearch();

            setTimeout(() => {
                expect(component.searchForm.get('numberFilter')?.value).toBe('SM001');
                expect(component.searchForm.get('nameFilter')?.value).toBe('John');
                expect(component.searchForm.get('statusFilter')?.value).toBe('ACTIVE');
                done();
            }, 100);
        });

        it('should handle partial filter values', () => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));
            component.searchForm.patchValue({
                numberFilter: 'SM',
                nameFilter: '',
                statusFilter: ''
            });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: 'SM',
                name: undefined,
                status: undefined
            });
        });

        it('should handle whitespace in filters', () => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));
            component.searchForm.patchValue({
                numberFilter: '  SM001  ',
                nameFilter: '  John  ',
                statusFilter: '  ACTIVE  '
            });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalled();
        });

        it('should handle case-insensitive search', () => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));
            component.searchForm.patchValue({
                nameFilter: 'john'
            });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: undefined,
                name: 'john',
                status: undefined
            });
        });

        it('should handle special characters in search', () => {
            mockStaffService.getStaffMembers.and.returnValue(of(mockStaffMembers));
            component.searchForm.patchValue({
                nameFilter: "O'Brien"
            });

            component.onSearch();

            expect(mockStaffService.getStaffMembers).toHaveBeenCalledWith({
                number: undefined,
                name: "O'Brien",
                status: undefined
            });
        });

        it('should handle undefined response', (done) => {
            mockStaffService.getStaffMembers.and.returnValue(of(undefined as any));

            component.onSearch();

            setTimeout(() => {
                expect(component.errorMessage()).toBe('no_results_found');
                done();
            }, 100);
        });

        it('should handle large result sets', (done) => {
            const largeResults = Array(100).fill(null).map((_, i) => ({
                mecanographicNumber: `SM${i.toString().padStart(3, '0')}`,
                name: `Staff ${i}`,
                email: `staff${i}@test.com`,
                phone: '+351912345678',
                currentStatus: 'ACTIVE',
                qualifications: []
            }));
            mockStaffService.getStaffMembers.and.returnValue(of(largeResults));

            component.onSearch();

            setTimeout(() => {
                expect(component.results().length).toBe(100);
                done();
            }, 100);
        });
    });

});

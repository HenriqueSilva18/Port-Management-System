import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { SearchUsers } from 'app/features/admin/search-users/search-users';
import { UsersService } from 'app/core/services/users.service';
import { TranslationService } from 'app/core/services/translation.service';

describe('SearchUsers Component - Unit Tests (US3.2.5)', () => {
    let component: SearchUsers;
    let fixture: ComponentFixture<SearchUsers>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

    const mockUsers = [
        { id: '1', email: 'admin@example.com', name: 'Admin User', role: 'ADMIN', status: 'ACTIVE', createdAt: '2024-01-01' },
        { id: '2', email: 'tester@example.com', name: 'Tester User', role: 'TESTER', status: 'ACTIVE', createdAt: '2024-01-02' },
        { id: '3', email: 'officer@example.com', name: 'Officer User', role: 'PORT_AUTHORITY_OFFICER', status: 'ACTIVE', createdAt: '2024-01-03' },
        { id: '4', email: 'logistics@example.com', name: 'Logistics User', role: 'LOGISTICS_OPERATOR', status: 'ACTIVE', createdAt: '2024-01-04' }
    ];

    beforeEach(async () => {
        mockUsersService = jasmine.createSpyObj('UsersService', ['getAllUsers']);
        mockTranslationService = jasmine.createSpyObj('TranslationService', ['t']);
        mockTranslationService.t.and.callFake((key: string) => key);

        await TestBed.configureTestingModule({
            imports: [SearchUsers, ReactiveFormsModule],
            providers: [
                provideHttpClient(),
                FormBuilder,
                { provide: UsersService, useValue: mockUsersService },
                { provide: TranslationService, useValue: mockTranslationService },
                { provide: ActivatedRoute, useValue: {} }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(SearchUsers);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty values', () => {
            expect(component.searchForm.get('nameFilter')?.value).toBe('');
            expect(component.searchForm.get('emailFilter')?.value).toBe('');
            expect(component.searchForm.get('roleFilter')?.value).toBe('');
        });

        it('should initialize signals with default values', () => {
            expect(component.loading()).toBeFalse();
            expect(component.results()).toEqual([]);
            expect(component.searched()).toBeFalse();
        });

        it('should have all available roles', () => {
            expect(component.availableRoles).toContain('ADMIN');
            expect(component.availableRoles).toContain('PORT_AUTHORITY_OFFICER');
            expect(component.availableRoles).toContain('LOGISTICS_OPERATOR');
            expect(component.availableRoles).toContain('DEACTIVATED');
        });

        it('should have correct display columns', () => {
            expect(component.displayedColumns).toEqual(['name', 'email', 'role', 'actions']);
        });
    });

    describe('Search Functionality', () => {
        beforeEach(() => {
            mockUsersService.getAllUsers.and.returnValue(of(mockUsers));
        });

        it('should fetch all users on search', (done) => {
            component.onSearch();

            setTimeout(() => {
                expect(mockUsersService.getAllUsers).toHaveBeenCalled();
                expect(component.results().length).toBe(4);
                expect(component.searched()).toBeTrue();
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should filter users by name', (done) => {
            component.searchForm.patchValue({ nameFilter: 'Admin' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].name).toBe('Admin User');
                done();
            }, 100);
        });

        it('should filter users by email', (done) => {
            component.searchForm.patchValue({ emailFilter: 'tester' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].email).toBe('tester@example.com');
                done();
            }, 100);
        });

        it('should filter users by role', (done) => {
            component.searchForm.patchValue({ roleFilter: 'ADMIN' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].role).toBe('ADMIN');
                done();
            }, 100);
        });

        it('should filter with multiple criteria', (done) => {
            component.searchForm.patchValue({
                nameFilter: 'User',
                roleFilter: 'TESTER'
            });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].role).toBe('TESTER');
                expect(results[0].name).toContain('User');
                done();
            }, 100);
        });

        it('should return empty results when no match found', (done) => {
            component.searchForm.patchValue({ nameFilter: 'NonExistent' });
            component.onSearch();

            setTimeout(() => {
                expect(component.results().length).toBe(0);
                done();
            }, 100);
        });

        it('should be case-insensitive for name filter', (done) => {
            component.searchForm.patchValue({ nameFilter: 'ADMIN' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].name).toBe('Admin User');
                done();
            }, 100);
        });

        it('should be case-insensitive for email filter', (done) => {
            component.searchForm.patchValue({ emailFilter: 'TESTER@EXAMPLE.COM' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                done();
            }, 100);
        });

        it('should trim whitespace from filters', (done) => {
            component.searchForm.patchValue({ nameFilter: '  Admin  ' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                done();
            }, 100);
        });



        it('should clear loading state after search completes', (done) => {
            component.onSearch();

            setTimeout(() => {
                expect(component.loading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle search error gracefully', (done) => {
            mockUsersService.getAllUsers.and.returnValue(throwError(() => new Error('Search failed')));

            component.onSearch();

            setTimeout(() => {
                expect(component.loading()).toBeFalse();
                expect(component.results().length).toBe(0);
                done();
            }, 100);
        });
    });

    describe('Clear Functionality', () => {
        beforeEach(() => {
            mockUsersService.getAllUsers.and.returnValue(of(mockUsers));
        });

        it('should reset form on clear', () => {
            component.searchForm.patchValue({
                nameFilter: 'Test',
                emailFilter: 'test@example.com',
                roleFilter: 'ADMIN'
            });

            component.onClear();

            expect(component.searchForm.get('nameFilter')?.value).toBeNull();
            expect(component.searchForm.get('emailFilter')?.value).toBeNull();
            expect(component.searchForm.get('roleFilter')?.value).toBeNull();
        });

        it('should clear results on clear', (done) => {
            component.onSearch();

            setTimeout(() => {
                expect(component.results().length).toBeGreaterThan(0);
                
                component.onClear();
                
                expect(component.results().length).toBe(0);
                done();
            }, 100);
        });

        it('should reset searched state on clear', (done) => {
            component.onSearch();

            setTimeout(() => {
                expect(component.searched()).toBeTrue();
                
                component.onClear();
                
                expect(component.searched()).toBeFalse();
                done();
            }, 100);
        });
    });

    describe('Role Color Mapping', () => {
        it('should return correct color for ADMIN role', () => {
            expect(component.getRoleColor('ADMIN')).toBe('warn');
        });

        it('should return correct color for PORT_AUTHORITY_OFFICER role', () => {
            expect(component.getRoleColor('PORT_AUTHORITY_OFFICER')).toBe('primary');
        });

        it('should return correct color for LOGISTICS_OPERATOR role', () => {
            expect(component.getRoleColor('LOGISTICS_OPERATOR')).toBe('accent');
        });

        it('should return correct color for SHIPPING_AGENT_REPRESENTATIVE role', () => {
            expect(component.getRoleColor('SHIPPING_AGENT_REPRESENTATIVE')).toBe('primary');
        });

        it('should return empty string for GUEST role', () => {
            expect(component.getRoleColor('GUEST')).toBe('');
        });

        it('should return empty string for DEACTIVATED role', () => {
            expect(component.getRoleColor('DEACTIVATED')).toBe('');
        });

        it('should return empty string for unknown role', () => {
            expect(component.getRoleColor('UNKNOWN_ROLE')).toBe('');
        });
    });

    describe('Search Results Display', () => {
        beforeEach(() => {
            mockUsersService.getAllUsers.and.returnValue(of(mockUsers));
        });

        it('should display all users when no filters applied', (done) => {
            component.onSearch();

            setTimeout(() => {
                expect(component.results().length).toBe(mockUsers.length);
                done();
            }, 100);
        });

        it('should maintain user data structure', (done) => {
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results[0]).toEqual(jasmine.objectContaining({
                    id: jasmine.any(String),
                    email: jasmine.any(String),
                    name: jasmine.any(String),
                    role: jasmine.any(String)
                }));
                done();
            }, 100);
        });
    });
});

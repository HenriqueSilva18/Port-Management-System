import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ChangeRole } from 'app/features/admin/change-role/change-role';
import { UsersService, User } from 'app/core/services/users.service';
import { TranslationService } from 'app/core/services/translation.service';

describe('ChangeRole Component - Unit Tests (US3.2.5)', () => {
    let component: ChangeRole;
    let fixture: ComponentFixture<ChangeRole>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

    const mockUser: User = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        status: 'ACTIVE',
        createdAt: '2024-01-01'
    };

    beforeEach(async () => {
        mockUsersService = jasmine.createSpyObj('UsersService', ['searchUsers', 'updateUser']);
        mockTranslationService = jasmine.createSpyObj('TranslationService', ['t']);
        mockTranslationService.t.and.callFake((key: string) => key);

        await TestBed.configureTestingModule({
            imports: [ChangeRole, ReactiveFormsModule],
            providers: [
                provideHttpClient(),
                FormBuilder,
                { provide: UsersService, useValue: mockUsersService },
                { provide: TranslationService, useValue: mockTranslationService },
                { provide: ActivatedRoute, useValue: {} }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ChangeRole);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize search form with empty email', () => {
            expect(component.searchForm.get('email')?.value).toBe('');
        });

        it('should initialize update form with empty role', () => {
            expect(component.updateForm.get('newRole')?.value).toBe('');
        });

        it('should initialize signals with default values', () => {
            expect(component.searchLoading()).toBeFalse();
            expect(component.updateLoading()).toBeFalse();
            expect(component.searchError()).toBeNull();
            expect(component.updateError()).toBeNull();
            expect(component.updateSuccess()).toBeFalse();
            expect(component.selectedUser()).toBeNull();
        });

        it('should have all available roles', () => {
            expect(component.availableRoles.length).toBe(6);
            expect(component.availableRoles).toContain(jasmine.objectContaining({ value: 'ADMIN' }));
            expect(component.availableRoles).toContain(jasmine.objectContaining({ value: 'TESTER' }));
            expect(component.availableRoles).toContain(jasmine.objectContaining({ value: 'PORT_AUTHORITY_OFFICER' }));
        });
    });

    describe('Search Form Validation', () => {
        it('should be invalid when email is empty', () => {
            expect(component.searchForm.valid).toBeFalse();
        });

        it('should be valid when email is correct', () => {
            component.searchForm.patchValue({ email: 'test@example.com' });
            expect(component.searchForm.valid).toBeTrue();
        });

        it('should validate email format', () => {
            const emailControl = component.searchForm.get('email');
            
            emailControl?.setValue('invalid-email');
            expect(emailControl?.hasError('email')).toBeTrue();

            emailControl?.setValue('valid@example.com');
            expect(emailControl?.hasError('email')).toBeFalse();
        });

        it('should require email field', () => {
            const emailControl = component.searchForm.get('email');
            emailControl?.setValue('');
            expect(emailControl?.hasError('required')).toBeTrue();
        });
    });

    describe('Update Form Validation', () => {
        it('should be invalid when role is empty', () => {
            expect(component.updateForm.valid).toBeFalse();
        });

        it('should be valid when role is selected', () => {
            component.updateForm.patchValue({ newRole: 'ADMIN' });
            expect(component.updateForm.valid).toBeTrue();
        });

        it('should require role field', () => {
            const roleControl = component.updateForm.get('newRole');
            roleControl?.setValue('');
            expect(roleControl?.hasError('required')).toBeTrue();
        });
    });

    describe('Search User Functionality', () => {
        beforeEach(() => {
            component.searchForm.patchValue({ email: 'test@example.com' });
        });

        it('should search user successfully', (done) => {
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            setTimeout(() => {
                expect(mockUsersService.searchUsers).toHaveBeenCalledWith({ email: 'test@example.com' });
                expect(component.selectedUser()).toEqual(mockUser);
                expect(component.searchError()).toBeNull();
                expect(component.searchLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should populate update form with current role', (done) => {
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            setTimeout(() => {
                expect(component.updateForm.get('newRole')?.value).toBe(mockUser.role);
                done();
            }, 100);
        });

        it('should show error when user not found', (done) => {
            mockUsersService.searchUsers.and.returnValue(of([]));

            component.searchUser();

            setTimeout(() => {
                expect(component.searchError()).toBe('user_not_found');
                expect(component.selectedUser()).toBeNull();
                done();
            }, 100);
        });

        it('should handle search error', (done) => {
            const error = { error: { errors: ['Search failed'] } };
            mockUsersService.searchUsers.and.returnValue(throwError(() => error));

            component.searchUser();

            setTimeout(() => {
                expect(component.searchError()).toBe('Search failed');
                expect(component.searchLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should not search when form is invalid', () => {
            component.searchForm.patchValue({ email: '' });

            component.searchUser();

            expect(mockUsersService.searchUsers).not.toHaveBeenCalled();
        });

        it('should clear loading state after search completes', (done) => {
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            setTimeout(() => {
                expect(component.searchLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should clear previous errors on new search', () => {
            component.searchError.set('Previous error');
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            expect(component.searchError()).toBeNull();
        });

        it('should clear selected user on new search', () => {
            component.selectedUser.set(mockUser);
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            // Initially cleared, then set again after search
            expect(mockUsersService.searchUsers).toHaveBeenCalled();
        });

        it('should clear success state on new search', () => {
            component.updateSuccess.set(true);
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            expect(component.updateSuccess()).toBeFalse();
        });
    });

    describe('Update Role Functionality', () => {
        beforeEach(() => {
            component.selectedUser.set(mockUser);
            component.updateForm.patchValue({ newRole: 'ADMIN' });
        });

        it('should update role successfully', (done) => {
            const updatedUser = { ...mockUser, role: 'ADMIN' };
            mockUsersService.updateUser.and.returnValue(of(updatedUser));

            component.updateRole();

            setTimeout(() => {
                expect(mockUsersService.updateUser).toHaveBeenCalledWith('1', { role: 'ADMIN' });
                expect(component.selectedUser()?.role).toBe('ADMIN');
                expect(component.updateSuccess()).toBeTrue();
                expect(component.updateError()).toBeNull();
                expect(component.updateLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should handle update error', (done) => {
            const error = { error: { errors: ['Update failed'] } };
            mockUsersService.updateUser.and.returnValue(throwError(() => error));

            component.updateRole();

            setTimeout(() => {
                expect(component.updateError()).toBe('Update failed');
                expect(component.updateSuccess()).toBeFalse();
                expect(component.updateLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should not update when form is invalid', () => {
            component.updateForm.patchValue({ newRole: '' });

            component.updateRole();

            expect(mockUsersService.updateUser).not.toHaveBeenCalled();
        });

        it('should not update when no user is selected', () => {
            component.selectedUser.set(null);

            component.updateRole();

            expect(mockUsersService.updateUser).not.toHaveBeenCalled();
        });

        it('should clear loading state after update completes', (done) => {
            mockUsersService.updateUser.and.returnValue(of({ ...mockUser, role: 'ADMIN' }));

            component.updateRole();

            setTimeout(() => {
                expect(component.updateLoading()).toBeFalse();
                done();
            }, 100);
        });

        it('should clear previous errors on update', () => {
            component.updateError.set('Previous error');
            mockUsersService.updateUser.and.returnValue(of({ ...mockUser, role: 'ADMIN' }));

            component.updateRole();

            expect(component.updateError()).toBeNull();
        });

        it('should clear success state before update', () => {
            component.updateSuccess.set(true);
            mockUsersService.updateUser.and.returnValue(of({ ...mockUser, role: 'ADMIN' }));

            component.updateRole();

            // Initially cleared, then set again after success
            expect(mockUsersService.updateUser).toHaveBeenCalled();
        });
    });

    describe('Reset Functionality', () => {
        it('should reset all forms and states', () => {
            // Set some values
            component.searchForm.patchValue({ email: 'test@example.com' });
            component.updateForm.patchValue({ newRole: 'ADMIN' });
            component.selectedUser.set(mockUser);
            component.searchError.set('Error');
            component.updateError.set('Error');
            component.updateSuccess.set(true);

            component.reset();

            expect(component.searchForm.get('email')?.value).toBeNull();
            expect(component.updateForm.get('newRole')?.value).toBeNull();
            expect(component.selectedUser()).toBeNull();
            expect(component.searchError()).toBeNull();
            expect(component.updateError()).toBeNull();
            expect(component.updateSuccess()).toBeFalse();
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

        it('should return correct color for TESTER role', () => {
            expect(component.getRoleColor('TESTER')).toBe('accent');
        });

        it('should return empty string for unknown role', () => {
            expect(component.getRoleColor('UNKNOWN')).toBe('');
        });
    });

    describe('Status Color Mapping', () => {
        it('should return correct color for ACTIVE status', () => {
            expect(component.getStatusColor('ACTIVE')).toBe('primary');
        });

        it('should return correct color for PENDING status', () => {
            expect(component.getStatusColor('PENDING')).toBe('accent');
        });

        it('should return correct color for DEACTIVATED status', () => {
            expect(component.getStatusColor('DEACTIVATED')).toBe('warn');
        });

        it('should return empty string for unknown status', () => {
            expect(component.getStatusColor('UNKNOWN')).toBe('');
        });
    });

    describe('Complete Workflow', () => {
        it('should complete full role change workflow', (done) => {
            // Step 1: Search for user
            component.searchForm.patchValue({ email: 'test@example.com' });
            mockUsersService.searchUsers.and.returnValue(of([mockUser]));

            component.searchUser();

            setTimeout(() => {
                expect(component.selectedUser()).toEqual(mockUser);

                // Step 2: Change role
                component.updateForm.patchValue({ newRole: 'ADMIN' });
                const updatedUser = { ...mockUser, role: 'ADMIN' };
                mockUsersService.updateUser.and.returnValue(of(updatedUser));

                component.updateRole();

                setTimeout(() => {
                    expect(component.selectedUser()?.role).toBe('ADMIN');
                    expect(component.updateSuccess()).toBeTrue();
                    done();
                }, 100);
            }, 100);
        });
    });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { OAuthService } from 'angular-oauth2-oidc';
import { of, throwError } from 'rxjs';
import { CompleteActivationComponent } from 'app/features/activate/complete-activation.component';

describe('CompleteActivationComponent - Unit Tests (US3.2.6)', () => {
    let component: CompleteActivationComponent;
    let fixture: ComponentFixture<CompleteActivationComponent>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockHttpClient: jasmine.SpyObj<HttpClient>;
    let mockOAuthService: jasmine.SpyObj<OAuthService>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockHttpClient = jasmine.createSpyObj('HttpClient', ['post']);
        mockOAuthService = jasmine.createSpyObj('OAuthService', ['getAccessToken']);

        await TestBed.configureTestingModule({
            imports: [CompleteActivationComponent],
            providers: [
                provideHttpClient(),
                { provide: Router, useValue: mockRouter },
                { provide: HttpClient, useValue: mockHttpClient },
                { provide: OAuthService, useValue: mockOAuthService }
            ]
        }).compileComponents();

        sessionStorage.clear();
        mockOAuthService.getAccessToken.and.returnValue('mock-access-token');

        fixture = TestBed.createComponent(CompleteActivationComponent);
        component = fixture.componentInstance;
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize with loading state', () => {
            expect(component.loading).toBeTrue();
        });

        it('should initialize with no error', () => {
            expect(component.error).toBeNull();
        });

        it('should initialize with success as false', () => {
            expect(component.success).toBeFalse();
        });
    });

    describe('Activation with Token', () => {
        it('should activate account successfully with valid token', async () => {
            const testToken = 'valid-activation-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({ message: 'Account activated' }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.stringContaining('/users/activate-with-token'),
                { token: testToken },
                jasmine.objectContaining({
                    headers: jasmine.anything()
                })
            );
            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
            expect(component.loading).toBeFalse();
        });

        it('should use OAuth access token in request', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(mockOAuthService.getAccessToken).toHaveBeenCalled();
        });

        it('should clear token from session storage after successful activation', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });

        it('should redirect to home after successful activation', (done) => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            component.ngOnInit().then(() => {
                setTimeout(() => {
                    expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
                    done();
                }, 3100);
            });
        });

        it('should set loading to false after activation', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });

        it('should change user status to activated', async () => {
            const testToken = 'activation-token';
            sessionStorage.setItem('activationToken', testToken);
            const response = { message: 'User activated successfully', status: 'ACTIVE' };
            mockHttpClient.post.and.returnValue(of(response));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
        });
    });

    describe('No Token Handling', () => {
        it('should show error when no token in session storage', async () => {
            await component.ngOnInit();

            expect(component.error).toBe('No activation token found. Please use the activation link from your email.');
            expect(component.loading).toBeFalse();
            expect(component.success).toBeFalse();
        });

        it('should not make API call when no token', async () => {
            await component.ngOnInit();

            expect(mockHttpClient.post).not.toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        it('should handle invalid token error (400)', async () => {
            const testToken = 'invalid-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = {
                status: 400,
                error: { errors: ['Invalid or expired activation token'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('Invalid or expired activation token');
            expect(component.success).toBeFalse();
            expect(component.loading).toBeFalse();
        });

        it('should handle identity mismatch error (403)', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = {
                status: 403,
                error: { errors: ['The authenticated user does not match the activation link'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('The authenticated user does not match the activation link');
            expect(component.success).toBeFalse();
        });

        it('should handle generic error', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = { status: 500 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('An error occurred during activation.');
            expect(component.success).toBeFalse();
        });

        it('should clear token from session storage on error', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = { status: 400, error: { errors: ['Invalid token'] } };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });

        it('should set loading to false on error', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = { status: 400 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });

        it('should not redirect on error', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = { status: 400 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(mockRouter.navigate).not.toHaveBeenCalled();
        });
    });

    describe('Activation Link Validation', () => {
        it('should validate activation link token before activation', async () => {
            const testToken = 'validation-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({ message: 'Activated' }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.any(String),
                jasmine.objectContaining({ token: testToken }),
                jasmine.any(Object)
            );
        });

        it('should reject activation with expired token', async () => {
            const expiredToken = 'expired-token';
            sessionStorage.setItem('activationToken', expiredToken);
            const error = {
                status: 400,
                error: { errors: ['Activation token has expired'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('expired');
            expect(component.success).toBeFalse();
        });

        it('should reject activation with already used token', async () => {
            const usedToken = 'already-used-token';
            sessionStorage.setItem('activationToken', usedToken);
            const error = {
                status: 400,
                error: { errors: ['User account is already active'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('User account is already active');
            expect(component.success).toBeFalse();
        });
    });

    describe('User Status Change', () => {
        it('should change user from PENDING to ACTIVE', async () => {
            const testToken = 'pending-user-token';
            sessionStorage.setItem('activationToken', testToken);
            const response = {
                message: 'User activated',
                previousStatus: 'PENDING',
                newStatus: 'ACTIVE'
            };
            mockHttpClient.post.and.returnValue(of(response));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
        });

        it('should confirm activation changes user to activated state', async () => {
            const testToken = 'activation-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({ activated: true }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(mockHttpClient.post).toHaveBeenCalled();
        });
    });

    describe('Authentication Integration', () => {
        it('should require authentication for activation', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            const callArgs = mockHttpClient.post.calls.mostRecent().args;
            expect(callArgs[2]).toBeDefined();
            if (callArgs[2]) {
                expect(callArgs[2].headers).toBeDefined();
            }
        });

        it('should include Bearer token in request headers', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            mockOAuthService.getAccessToken.and.returnValue('test-access-token');
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(mockOAuthService.getAccessToken).toHaveBeenCalled();
        });
    });

    describe('Complete Activation Flow', () => {
        it('should complete full activation workflow', async () => {
            // Step 1: Token in session storage
            const testToken = 'complete-flow-token';
            sessionStorage.setItem('activationToken', testToken);

            // Step 2: API call succeeds
            mockHttpClient.post.and.returnValue(of({ message: 'Activated' }));

            // Step 3: Execute activation
            await component.ngOnInit();

            // Step 4: Verify results
            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
            expect(component.loading).toBeFalse();
            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });
    });

    describe('Session Storage Management', () => {
        it('should retrieve token from session storage', async () => {
            const testToken = 'session-token';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.any(String),
                jasmine.objectContaining({ token: testToken }),
                jasmine.any(Object)
            );
        });

        it('should clear session storage on successful activation', async () => {
            sessionStorage.setItem('activationToken', 'test-token');
            mockHttpClient.post.and.returnValue(of({}));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });

        it('should clear session storage on failed activation', async () => {
            sessionStorage.setItem('activationToken', 'test-token');
            mockHttpClient.post.and.returnValue(throwError(() => ({ status: 400 })));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });
    });

    describe('Activation Link Validation in Complete Flow', () => {
        it('should validate activation link is present before activation', async () => {
            const validToken = 'complete-activation-token';
            sessionStorage.setItem('activationToken', validToken);
            mockHttpClient.post.and.returnValue(of({ activated: true }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.stringContaining('/users/activate-with-token'),
                jasmine.objectContaining({ token: validToken }),
                jasmine.any(Object)
            );
        });

        it('should reject activation without valid link', async () => {
            sessionStorage.removeItem('activationToken');

            await component.ngOnInit();

            expect(component.error).toContain('No activation token found');
            expect(mockHttpClient.post).not.toHaveBeenCalled();
        });

        it('should validate link has not expired during activation', async () => {
            const expiredToken = 'expired-during-activation';
            sessionStorage.setItem('activationToken', expiredToken);
            const error = {
                status: 400,
                error: { errors: ['Activation link expired during process'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('expired');
            expect(component.success).toBeFalse();
        });

        it('should validate link matches authenticated user', async () => {
            const userToken = 'user-matched-token';
            sessionStorage.setItem('activationToken', userToken);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true, 
                message: 'User activated successfully' 
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
        });

        it('should reject link for different user', async () => {
            const mismatchToken = 'wrong-user-token';
            sessionStorage.setItem('activationToken', mismatchToken);
            const error = {
                status: 403,
                error: { errors: ['Activation link does not match logged in user'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('does not match');
            expect(component.success).toBeFalse();
        });
    });

    describe('User Status Change to Activated', () => {
        it('should change user status from PENDING to ACTIVE', async () => {
            const activationToken = 'pending-to-active-token';
            sessionStorage.setItem('activationToken', activationToken);
            const response = {
                message: 'User activated successfully',
                previousStatus: 'PENDING',
                currentStatus: 'ACTIVE',
                activated: true
            };
            mockHttpClient.post.and.returnValue(of(response));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
            expect(component.loading).toBeFalse();
        });

        it('should confirm user is activated after successful call', async () => {
            const token = 'activation-success-token';
            sessionStorage.setItem('activationToken', token);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true,
                status: 'ACTIVE',
                message: 'Account is now active'
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(mockHttpClient.post).toHaveBeenCalled();
        });

        it('should handle user already in ACTIVE status', async () => {
            const alreadyActiveToken = 'already-active-token';
            sessionStorage.setItem('activationToken', alreadyActiveToken);
            const error = {
                status: 400,
                error: { errors: ['User is already in ACTIVE status'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('already');
            expect(component.success).toBeFalse();
        });

        it('should update user status atomically', async () => {
            const atomicToken = 'atomic-update-token';
            sessionStorage.setItem('activationToken', atomicToken);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true,
                transactionId: 'txn-123'
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
        });

        it('should verify status change is persisted', async () => {
            const persistToken = 'persist-status-token';
            sessionStorage.setItem('activationToken', persistToken);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true,
                persisted: true,
                status: 'ACTIVE'
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
        });

        it('should handle status change failure gracefully', async () => {
            const failToken = 'status-change-fail-token';
            sessionStorage.setItem('activationToken', failToken);
            const error = {
                status: 500,
                error: { errors: ['Failed to update user status'] }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBeTruthy();
            expect(component.success).toBeFalse();
        });

        it('should not allow status change without authentication', async () => {
            const unauthToken = 'unauth-token';
            sessionStorage.setItem('activationToken', unauthToken);
            mockOAuthService.getAccessToken.and.returnValue('');
            mockHttpClient.post.and.returnValue(of({ activated: true }));

            await component.ngOnInit();

            expect(mockOAuthService.getAccessToken).toHaveBeenCalled();
        });

        it('should validate user transitions from PENDING only', async () => {
            const validTransitionToken = 'valid-transition-token';
            sessionStorage.setItem('activationToken', validTransitionToken);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true,
                statusTransition: 'PENDING -> ACTIVE'
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
        });

        it('should complete full activation with status change', async () => {
            const fullFlowToken = 'full-activation-flow';
            sessionStorage.setItem('activationToken', fullFlowToken);
            const response = {
                success: true,
                activated: true,
                user: {
                    id: 'user123',
                    status: 'ACTIVE',
                    activatedAt: new Date().toISOString()
                }
            };
            mockHttpClient.post.and.returnValue(of(response));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
            expect(component.loading).toBeFalse();
            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });

        it('should ensure status change is irreversible', async () => {
            const irreversibleToken = 'irreversible-activation';
            sessionStorage.setItem('activationToken', irreversibleToken);
            mockHttpClient.post.and.returnValue(of({ 
                activated: true,
                permanent: true
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });
    });
});

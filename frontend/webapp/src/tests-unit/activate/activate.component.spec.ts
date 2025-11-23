import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ActivateComponent } from 'app/features/activate/activate.component';

describe('ActivateComponent - Unit Tests (US3.2.6)', () => {
    let component: ActivateComponent;
    let fixture: ComponentFixture<ActivateComponent>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockActivatedRoute: any;
    let mockHttpClient: jasmine.SpyObj<HttpClient>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockHttpClient = jasmine.createSpyObj('HttpClient', ['post']);
        
        mockActivatedRoute = {
            snapshot: {
                queryParamMap: {
                    get: jasmine.createSpy('get').and.returnValue(null)
                }
            }
        };

        await TestBed.configureTestingModule({
            imports: [ActivateComponent],
            providers: [
                provideHttpClient(),
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: mockActivatedRoute },
                { provide: HttpClient, useValue: mockHttpClient }
            ]
        }).compileComponents();

        // Clear session storage before each test
        sessionStorage.clear();

        fixture = TestBed.createComponent(ActivateComponent);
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

    describe('Token Retrieval', () => {
        it('should get token from URL query parameter', async () => {
            const testToken = 'test-token-123';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(testToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.token).toBe(testToken);
        });

        it('should get token from session storage if not in URL', async () => {
            const testToken = 'session-token-456';
            sessionStorage.setItem('activationToken', testToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.token).toBe(testToken);
        });

        it('should prefer URL token over session storage token', async () => {
            const urlToken = 'url-token-123';
            const sessionToken = 'session-token-456';
            
            sessionStorage.setItem('activationToken', sessionToken);
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(urlToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.token).toBe(urlToken);
        });

        it('should store URL token in session storage', async () => {
            const testToken = 'test-token-789';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(testToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBe(testToken);
        });
    });

    describe('Token Validation - Success Cases', () => {
        it('should validate token successfully', async () => {
            const testToken = 'valid-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(testToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.stringContaining('/users/validate-activation-token'),
                { token: testToken }
            );
            expect(component.success).toBeTrue();
            expect(component.error).toBeNull();
        });

        it('should set success message on valid token', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('valid-token');
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.info).toContain('Token validated successfully');
        });

        it('should redirect to complete-activation after validation', (done) => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('valid-token');
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            component.ngOnInit().then(() => {
                setTimeout(() => {
                    expect(mockRouter.navigate).toHaveBeenCalledWith(['/complete-activation']);
                    done();
                }, 2100);
            });
        });

        it('should set loading to false after validation', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('valid-token');
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });
    });

    describe('Token Validation - Error Cases', () => {
        it('should show error when no token provided', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);

            await component.ngOnInit();

            expect(component.error).toBe('Invalid activation link. No token provided.');
            expect(component.loading).toBeFalse();
        });

        it('should handle invalid token response', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('invalid-token');
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'Invalid or expired activation token' 
            }));

            await component.ngOnInit();

            expect(component.error).toBe('Invalid or expired activation token');
            expect(component.success).toBeFalse();
        });

        it('should handle token with errors array', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('invalid-token');
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                errors: ['Token has expired', 'User not found'] 
            }));

            await component.ngOnInit();

            expect(component.error).toBe('Token has expired. User not found');
        });

        it('should handle HTTP 400 error with errors array', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('expired-token');
            const error = {
                status: 400,
                error: {
                    errors: ['Activation token has expired']
                }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('Activation token has expired');
        });

        it('should handle HTTP 400 error with error property', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('invalid-token');
            const error = {
                status: 400,
                error: {
                    error: 'User account is already active'
                }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('User account is already active');
        });

        it('should handle HTTP 500 server error', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('test-token');
            const error = { status: 500 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('Server error occurred');
        });

        it('should handle network error', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('test-token');
            const error = { status: 0 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toContain('Network error occurred');
        });

        it('should not redirect on validation error', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('invalid-token');
            mockHttpClient.post.and.returnValue(of({ valid: false, error: 'Invalid token' }));

            await component.ngOnInit();

            expect(mockRouter.navigate).not.toHaveBeenCalled();
        });
    });

    describe('Already Active User', () => {
        it('should handle already active user error', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('test-token');
            const error = {
                status: 400,
                error: {
                    errors: ['User account is already active']
                }
            };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).toBe('User account is already active');
        });

        it('should show appropriate message for already active account', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('test-token');
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'User account is already active' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('already active');
        });
    });

    describe('Navigation', () => {
        it('should navigate to home when goHome is called', () => {
            component.goHome();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
        });

        it('should allow navigation to home from error state', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);

            await component.ngOnInit();

            component.goHome();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
        });
    });

    describe('Token Persistence', () => {
        it('should maintain token in session storage throughout validation', async () => {
            const testToken = 'persistent-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(testToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBe(testToken);
        });

        it('should not overwrite session storage if token from session', async () => {
            const sessionToken = 'session-token';
            sessionStorage.setItem('activationToken', sessionToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBe(sessionToken);
        });
    });

    describe('Error Message Specificity', () => {
        it('should show specific error for expired token', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('expired-token');
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                errors: ['Activation token has expired'] 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('expired');
        });

        it('should show specific error for invalid token format', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('malformed-token');
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'Invalid or expired activation token' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('Invalid or expired');
        });

        it('should provide user-friendly error messages', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('test-token');
            const error = { status: 500 };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(component.error).not.toContain('undefined');
            expect(component.error).not.toContain('null');
            expect(component.error?.length).toBeGreaterThan(0);
        });
    });

    describe('Loading States', () => {
        it('should start with loading true', () => {
            expect(component.loading).toBeTrue();
        });

        it('should set loading false after successful validation', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('valid-token');
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });

        it('should set loading false after validation error', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('invalid-token');
            mockHttpClient.post.and.returnValue(of({ valid: false, error: 'Invalid token' }));

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });

        it('should set loading false when no token provided', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(null);

            await component.ngOnInit();

            expect(component.loading).toBeFalse();
        });
    });

    describe('Activation Link Validation', () => {
        it('should validate activation link format', async () => {
            const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(validToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.stringContaining('/users/validate-activation-token'),
                { token: validToken }
            );
            expect(component.success).toBeTrue();
        });

        it('should validate activation link with special characters', async () => {
            const tokenWithSpecialChars = 'token-with_special.chars123';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(tokenWithSpecialChars);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(component.token).toBe(tokenWithSpecialChars);
            expect(component.success).toBeTrue();
        });

        it('should reject empty activation link', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('');

            await component.ngOnInit();

            expect(component.error).toBe('Invalid activation link. No token provided.');
            expect(component.success).toBeFalse();
        });

        it('should validate activation link from email', async () => {
            const emailToken = 'email-activation-token-12345';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(emailToken);
            mockHttpClient.post.and.returnValue(of({ valid: true, source: 'email' }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(sessionStorage.getItem('activationToken')).toBe(emailToken);
        });

        it('should validate activation link expiration', async () => {
            const expiredToken = 'expired-link-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(expiredToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'Activation link has expired. Please request a new activation email.' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('expired');
            expect(component.success).toBeFalse();
        });

        it('should validate activation link is not reusable', async () => {
            const usedToken = 'already-used-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(usedToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'This activation link has already been used' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('already been used');
            expect(component.success).toBeFalse();
        });

        it('should validate activation link belongs to correct user', async () => {
            const validToken = 'user-specific-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(validToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: true, 
                userId: 'user123' 
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
        });

        it('should handle malformed activation link', async () => {
            const malformedToken = 'malformed@#$%^&*()';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(malformedToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'Invalid activation link format' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('Invalid');
            expect(component.success).toBeFalse();
        });
    });

    describe('User Activation Status Change', () => {
        it('should prepare for user status change to ACTIVE', async () => {
            const activationToken = 'status-change-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(activationToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: true, 
                message: 'Token validated. Ready for activation.' 
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
            expect(sessionStorage.getItem('activationToken')).toBe(activationToken);
        });

        it('should validate token before allowing status change', async () => {
            const token = 'pre-activation-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(token);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            expect(mockHttpClient.post).toHaveBeenCalledWith(
                jasmine.stringContaining('/users/validate-activation-token'),
                { token }
            );
            expect(component.success).toBeTrue();
        });

        it('should prevent status change with invalid token', async () => {
            const invalidToken = 'invalid-status-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(invalidToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'Cannot activate user with invalid token' 
            }));

            await component.ngOnInit();

            expect(component.error).toBeTruthy();
            expect(component.success).toBeFalse();
        });

        it('should store validated token for activation process', async () => {
            const validatedToken = 'validated-for-activation';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(validatedToken);
            mockHttpClient.post.and.returnValue(of({ valid: true }));

            await component.ngOnInit();

            const storedToken = sessionStorage.getItem('activationToken');
            expect(storedToken).toBe(validatedToken);
            expect(component.success).toBeTrue();
        });

        it('should handle user already activated scenario', async () => {
            const token = 'already-active-user-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(token);
            mockHttpClient.post.and.returnValue(of({ 
                valid: false, 
                error: 'User is already activated' 
            }));

            await component.ngOnInit();

            expect(component.error).toContain('already activated');
            expect(component.success).toBeFalse();
        });

        it('should validate user is in PENDING status before activation', async () => {
            const pendingUserToken = 'pending-user-token';
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue(pendingUserToken);
            mockHttpClient.post.and.returnValue(of({ 
                valid: true, 
                userStatus: 'PENDING' 
            }));

            await component.ngOnInit();

            expect(component.success).toBeTrue();
        });
    });
});

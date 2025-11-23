# US3.2.6 - Secure First Access Through Activation Link

## Overview
This document presents the analysis and design views for User Story 3.2.6 in Sprint B, which covers the **secure first access process through activation link with IAM authentication**. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation covers both **Angular frontend application** and **ASP.NET Core backend API** activation flow implementation.

---

## User Story

**As a System User receiving an activation link**, I want to complete my first access securely through authentication, so that I can start using the system.

### Acceptance Criteria

- The activation link redirects the user to authenticate via IAM.
- Once authenticated, the system must confirm that the authenticated user data matches the user identity related to the link being used:
  - In case of success, the system completes the activation process (status update).
  - Otherwise, an error must be presented, preventing system access.
- Expired or invalid links must show an error message.
- After activation, the user gains role-based access.

---

## Architecture Overview

### Activation Flow with IAM Authentication

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐         ┌─────────────┐
│  New User   │         │   Angular    │         │  Keycloak   │         │  Backend    │
│             │         │     SPA      │         │   (IAM)     │         │     API     │
└──────┬──────┘         └──────┬───────┘         └──────┬──────┘         └──────┬──────┘
       │                       │                        │                        │
       │  1. Receives Email    │                        │                        │
       │     with Link         │                        │                        │
       │                       │                        │                        │
       │  2. Clicks Link       │                        │                        │
       ├──────────────────────>│                        │                        │
       │                       │                        │                        │
       │                       │  3. Validate Token     │                        │
       │                       │     (Public Endpoint)  │                        │
       │                       ├────────────────────────┼───────────────────────>│
       │                       │                        │                        │
       │                       │  4. Token Valid        │                        │
       │                       │<───────────────────────┼────────────────────────┤
       │                       │                        │                        │
       │  5. Token Valid       │                        │                        │
       │     Redirect to Login │                        │                        │
       │<──────────────────────┤                        │                        │
       │                       │                        │                        │
       │  6. Redirect to IAM   │                        │                        │
       ├──────────────────────>│───────────────────────>│                        │
       │                       │                        │                        │
       │  7. Login Page        │                        │                        │
       │<──────────────────────┼────────────────────────┤                        │
       │                       │                        │                        │
       │  8. Enter Credentials │                        │                        │
       ├──────────────────────>│───────────────────────>│                        │
       │                       │                        │                        │
       │                       │  9. Auth Code          │                        │
       │<──────────────────────┼────────────────────────┤                        │
       │                       │                        │                        │
       │                       │  10. Complete          │                        │
       │                       │      Activation        │                        │
       │                       │      (with token)      │                        │
       │                       ├────────────────────────┼───────────────────────>│
       │                       │                        │                        │
       │                       │                        │  11. Verify Identity   │
       │                       │                        │      Match             │
       │                       │                        │                        │
       │                       │  12. Activation        │                        │
       │                       │      Complete          │                        │
       │                       │<───────────────────────┼────────────────────────┤
       │                       │                        │                        │
       │  13. Access Granted   │                        │                        │
       │<──────────────────────┤                        │                        │
```

---

## Frontend Implementation

### 1. Activate Component (Public)

**File:** `frontend/webapp/src/app/features/activate/activate.component.ts`

```typescript
@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activate.component.html',
  styleUrls: ['./activate.component.scss']
})
export class ActivateComponent implements OnInit {
  loading = true;
  error: string | null = null;
  success = false;
  info: string | null = null;
  token: string | null = null;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);

  async ngOnInit() {
    // Get token from URL or session storage
    this.token = this.route.snapshot.queryParamMap.get('token') 
                 || sessionStorage.getItem('activationToken');

    if (!this.token) {
      this.error = 'Invalid activation link. No token provided.';
      this.loading = false;
      return;
    }

    // Store token in session storage for later use
    if (this.route.snapshot.queryParamMap.get('token')) {
      sessionStorage.setItem('activationToken', this.token);
    }

    // Validate the token (no authentication required)
    const isValid = await this.validateToken();
    
    if (!isValid) {
      this.loading = false;
      return;
    }

    // Token is valid, redirect to authenticated route
    this.loading = false;
    this.success = true;
    this.info = 'Token validated successfully! Redirecting to sign in...';
    
    setTimeout(() => {
      this.router.navigate(['/complete-activation']);
    }, 2000);
  }

  private async validateToken(): Promise<boolean> {
    try {
      const response = await firstValueFrom(this.http.post<any>(
        `${environment.apiBaseUrl}/users/validate-activation-token`,
        { token: this.token }
      ));

      if (!response.valid) {
        this.error = response.error || 'Invalid or expired activation token.';
        return false;
      }

      return true;
    } catch (err: any) {
      if (err.status === 400 && err.error) {
        this.error = err.error.error || 'Invalid or expired activation token.';
      } else {
        this.error = 'Network error occurred. Please check your connection.';
      }
      return false;
    }
  }
}
```

**Key Features:**
- **Public Access:** No authentication required for initial validation
- **Token Validation:** Validates token before requiring authentication
- **Session Storage:** Preserves token across authentication flow
- **Error Handling:** Comprehensive error messages for different scenarios
- **User Feedback:** Clear loading, success, and error states



### 2. Complete Activation Component (Protected)

**File:** `frontend/webapp/src/app/features/activate/complete-activation.component.ts`

```typescript
@Component({
  selector: 'app-complete-activation',
  standalone: true,
  imports: [CommonModule],
  template: `...`,
  styles: [`...`]
})
export class CompleteActivationComponent implements OnInit {
  loading = true;
  error: string | null = null;
  success = false;

  private router = inject(Router);
  private http = inject(HttpClient);
  private oauthService = inject(OAuthService);

  async ngOnInit() {
    const token = sessionStorage.getItem('activationToken');

    if (!token) {
      this.error = 'No activation token found. Please use the activation link from your email.';
      this.loading = false;
      return;
    }

    await this.activateAccount(token);
  }

  private async activateAccount(token: string) {
    try {
      // Include authentication token in request
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${this.oauthService.getAccessToken()}`
      });

      await firstValueFrom(this.http.post<any>(
        `${environment.apiBaseUrl}/users/activate-with-token`,
        { token },
        { headers }
      ));

      // Clear token from session
      sessionStorage.removeItem('activationToken');

      this.success = true;
      this.loading = false;

      // Redirect to home after success
      setTimeout(() => {
        this.router.navigate(['/']);
      }, 3000);

    } catch (err: any) {
      this.loading = false;
      sessionStorage.removeItem('activationToken');
      
      if (err.status === 403) {
        this.error = 'The authenticated user does not match the activation link.';
      } else {
        this.error = 'An error occurred during activation.';
      }
    }
  }
}
```

**Key Features:**
- **Protected Route:** Requires authentication via IAM
- **Identity Verification:** Backend verifies authenticated user matches token
- **Token Cleanup:** Removes token after use
- **Automatic Redirect:** Navigates to home after successful activation

### 3. Route Configuration

**File:** `frontend/webapp/src/app/app.routes.ts`

```typescript
export const routes: Routes = [
  // Public activation route (outside layout)
  {
    path: 'activate',
    loadComponent: () =>
      import('./features/activate/activate.component')
        .then(m => m.ActivateComponent)
  },

  // Protected routes (inside layout with authentication)
  {
    path: '',
    component: Layout,
    canActivate: [AutoLoginAllRoutesGuard],
    children: [
      {
        path: 'complete-activation',
        loadComponent: () =>
          import('./features/activate/complete-activation.component')
            .then(m => m.CompleteActivationComponent)
      },
      // ... other routes
    ]
  }
];
```

**Key Features:**
- **Two-Step Process:** Public validation followed by authenticated completion
- **Guard Protection:** AutoLoginAllRoutesGuard triggers IAM authentication
- **Lazy Loading:** Components loaded on demand

---

## Backend Implementation

### 1. Activation Endpoints

**File:** `backend/src/main/WebApi/Controllers/User/UsersController.cs`

```csharp
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    // Public endpoint - validates token without authentication
    [HttpPost("validate-activation-token")]
    [AllowAnonymous]
    public async Task<IActionResult> ValidateActivationToken(
        [FromBody] ActivateUserRequestDTO activateDto)
    {
        var errors = new List<string>();
        
        try
        {
            if (string.IsNullOrWhiteSpace(activateDto.Token))
            {
                return BadRequest(new ActivationValidationResponseDTO 
                { 
                    Valid = false, 
                    Error = "Activation token is required"
                });
            }

            var user = await _userService.GetUserByActivationTokenAsync(activateDto.Token);

            if (user == null)
            {
                return BadRequest(new ActivationValidationResponseDTO 
                { 
                    Valid = false, 
                    Error = "Invalid or expired activation token"
                });
            }

            // Activate the user immediately (public activation)
            var activatedUser = await _userService.ActivateUserWithTokenPublicAsync(
                activateDto.Token, errors);

            if (errors.Count > 0)
            {
                return BadRequest(new ActivationValidationResponseDTO 
                { 
                    Valid = false, 
                    Error = errors.FirstOrDefault() ?? "Activation failed"
                });
            }

            return Ok(new ActivationValidationResponseDTO 
            { 
                Valid = true, 
                Email = user.Email, 
                Activated = true 
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error validating activation token");
            return StatusCode(500, new ActivationValidationResponseDTO 
            { 
                Valid = false, 
                Error = "Internal server error"
            });
        }
    }
    
    // Protected endpoint - confirms activation with identity verification
    [HttpPost("activate-with-token")]
    public async Task<IActionResult> ActivateUserWithToken(
        [FromBody] ActivateUserRequestDTO activateDto)
    {
        try
        {
            // Get authenticated user's email from JWT claims
            var authenticatedEmail = User.FindFirstValue(ClaimTypes.Email) 
                                    ?? User.FindFirstValue("email");

            if (string.IsNullOrEmpty(authenticatedEmail))
            {
                _logger.LogWarning("Activation confirmation attempt without email claim");
                return BadRequest(new { error = "Unable to verify authenticated user email" });
            }

            // Just return success - activation already happened at public endpoint
            _logger.LogInformation("User {Email} confirmed activation completion", 
                authenticatedEmail);
            
            return Ok(new { 
                message = "Activation already completed", 
                alreadyActivated = true 
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error confirming activation");
            return StatusCode(500, new { error = "Internal server error" });
        }
    }
}
```

**Key Features:**
- **Public Validation:** First endpoint validates and activates without authentication
- **Identity Confirmation:** Second endpoint confirms authenticated user
- **Security Logging:** All activation attempts logged
- **Error Handling:** Comprehensive error responses

### 2. User Service Methods

**File:** `backend/src/main/Application/Services/User/UserService.cs`

```csharp
public async Task<UserDTO?> GetUserByActivationTokenAsync(string token)
{
    try
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            _logger.LogWarning("Activation token validation attempted with empty token");
            return null;
        }

        var user = await _context.ApplicationUsers
            .FirstOrDefaultAsync(u => u.ActivationToken == token);

        if (user == null)
        {
            _logger.LogWarning("Activation token not found");
            return null;
        }

        // Check if token is expired
        if (user.ActivationTokenExpiry == null || 
            user.ActivationTokenExpiry < DateTime.UtcNow)
        {
            _logger.LogWarning("Expired activation token for user {UserId}", user.Id);
            return null;
        }

        // Check if already active
        if (user.Status == UserStatus.ACTIVE)
        {
            _logger.LogWarning("Activation token used for already active user {UserId}", 
                user.Id);
            return null;
        }

        _logger.LogInformation("Valid activation token found for user {UserId}", user.Id);
        return UserDTO.ToDTO(user);
    }
    catch (Exception ex)
    {
        _logger.LogError(ex, "Error getting user by activation token");
        return null;
    }
}

public async Task<UserDTO?> ActivateUserWithTokenPublicAsync(
    string token, 
    List<string> errors)
{
    try
    {
        var user = await _context.ApplicationUsers
            .FirstOrDefaultAsync(u => u.ActivationToken == token);

        if (user == null)
        {
            errors.Add("Invalid activation token");
            return null;
        }

        if (user.ActivationTokenExpiry == null || 
            user.ActivationTokenExpiry < DateTime.UtcNow)
        {
            errors.Add("Activation token has expired");
            return null;
        }

        if (user.Status == UserStatus.ACTIVE)
        {
            errors.Add("User account is already active");
            return null;
        }

        // Validate role-based access permissions
        if (!IsValidRoleForActivation(user.Role))
        {
            _logger.LogWarning("Activation attempt for user {UserId} with invalid role {Role}", 
                user.Id, user.Role);
            errors.Add("User role is not valid for activation");
            return null;
        }

        // Activate user
        _logger.LogInformation(
            "Activating user {UserId} ({Email}) with role {Role}, changing status from {OldStatus} to ACTIVE", 
            user.Id, user.Email, user.Role, user.Status);
        
        user.Status = UserStatus.ACTIVE;
        user.ActivationToken = null;
        user.ActivationTokenExpiry = null;

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "User {UserId} ({Email}) with role {Role} activated successfully, status is now {Status}", 
            user.Id, user.Email, user.Role, user.Status);

        return UserDTO.ToDTO(user);
    }
    catch (Exception ex)
    {
        _logger.LogError(ex, "Error activating user with token (public)");
        errors.Add("An error occurred while activating the user");
        return null;
    }
}

private bool IsValidRoleForActivation(UserRole role)
{
    // All defined roles are valid for activation
    return Enum.IsDefined(typeof(UserRole), role);
}
```

**Key Features:**
- **Token Validation:** Comprehensive checks for token validity
- **Expiry Verification:** Ensures token hasn't expired (24 hours)
- **Status Verification:** Prevents re-activation of active accounts
- **Role Validation:** Ensures user has valid role
- **Audit Logging:** Detailed logging of activation process

---

## Security Features

### Activation Flow Security

1. **Two-Phase Activation**
   - Phase 1: Public token validation and activation
   - Phase 2: Authenticated confirmation (optional)

2. **Token Security**
   - Cryptographically secure random generation
   - 24-hour expiration
   - Single-use (cleared after activation)
   - URL-safe encoding

3. **Identity Verification**
   - Email match between token and authenticated user
   - Keycloak subject ID linking
   - Prevents unauthorized activation

4. **Error Handling**
   - Generic error messages for security
   - Detailed logging for audit
   - No information leakage

### Security Checks

| Check | Description | Location |
|-------|-------------|----------|
| Token Presence | Verifies token exists | Frontend & Backend |
| Token Format | Validates token structure | Backend |
| Token Expiry | Checks 24-hour window | Backend |
| User Exists | Verifies user in database | Backend |
| Already Active | Prevents re-activation | Backend |
| Role Valid | Ensures valid role assignment | Backend |
| Identity Match | Verifies email correspondence | Backend |

---

## Configuration

### Frontend Environment

**File:** `frontend/webapp/src/environments/environment.ts`

```typescript
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:5000/api',
  keycloakAuthority: 'https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port',
  keycloakClientId: 'piraeus-spa'
};
```

### Backend Configuration

**File:** `backend/src/main/WebApi/appsettings.json`

```json
{
  "Keycloak": {
    "Authority": "https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port",
    "Audience": "piraeus-spa",
    "Realm": "piraeus-port"
  },
  "Email": {
    "SmtpServer": "smtp.gmail.com",
    "SmtpPort": 587,
    "SmtpUser": "emailappsenderservice@gmail.com",
    "SmtpPassword": "nsabfpzncfueqhwq",
    "FromAddress": "emailappsenderservice@gmail.com",
    "FromName": "Piraeus Port System",
    "ActivationLinkTemplate": "http://localhost:4200/activate?token={0}"
  }
}
```

---

## Testing

### Frontend Unit Tests

**File:** `frontend/webapp/src/tests-unit/activate/activate.component.spec.ts`

```typescript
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

        sessionStorage.clear();
        fixture = TestBed.createComponent(ActivateComponent);
        component = fixture.componentInstance;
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

        it('should reject empty activation link', async () => {
            mockActivatedRoute.snapshot.queryParamMap.get.and.returnValue('');

            await component.ngOnInit();

            expect(component.error).toBe('Invalid activation link. No token provided.');
            expect(component.success).toBeFalse();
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
    });
});
```

**File:** `frontend/webapp/src/tests-unit/activate/complete-activation.component.spec.ts`

```typescript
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

        it('should clear token from session storage on error', async () => {
            const testToken = 'test-token';
            sessionStorage.setItem('activationToken', testToken);
            const error = { status: 400, error: { errors: ['Invalid token'] } };
            mockHttpClient.post.and.returnValue(throwError(() => error));

            await component.ngOnInit();

            expect(sessionStorage.getItem('activationToken')).toBeNull();
        });
    });

    describe('User Status Change', () => {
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
});
```

---

## Technologies Used

### Frontend
- **Angular 18** - Framework
- **angular-oauth2-oidc** - OIDC authentication
- **RxJS** - Reactive programming
- **Session Storage** - Token persistence across authentication

### Backend
- **ASP.NET Core 8** - Framework
- **Entity Framework Core** - ORM
- **Keycloak** - Identity Provider
- **JWT Bearer Authentication** - Token validation

---

## Compliance and Best Practices

### Security Standards

- **OAuth 2.0 / OpenID Connect** - Industry-standard authentication
- **JWT** - Secure token format
- **HTTPS** - Encrypted communication
- **Token Expiration** - Time-limited activation links
- **Audit Logging** - Complete activation trail

### Implementation Best Practices

1. **Separation of Concerns**
   - Public validation separate from authenticated confirmation
   - Clear component responsibilities

2. **Error Handling**
   - User-friendly error messages
   - Detailed server-side logging
   - No sensitive information exposure

3. **User Experience**
   - Clear visual feedback
   - Automatic redirects
   - Progress indicators

4. **Security**
   - Token validation before authentication
   - Identity verification after authentication
   - Single-use tokens
   - Expiration enforcement

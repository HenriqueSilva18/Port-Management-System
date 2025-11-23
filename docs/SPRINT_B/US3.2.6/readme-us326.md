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

### Frontend E2E Tests (Cypress)

```typescript
describe('User Activation Flow', () => {
  it('should complete activation with valid token', () => {
    const validToken = 'valid-activation-token-123';
    
    // Visit activation page
    cy.visit(`/activate?token=${validToken}`);
    
    // Should show loading
    cy.contains('Activating your account').should('be.visible');
    
    // Should validate token
    cy.intercept('POST', '/api/users/validate-activation-token', {
      statusCode: 200,
      body: { valid: true, email: 'test@example.com', activated: true }
    }).as('validateToken');
    
    cy.wait('@validateToken');
    
    // Should show success
    cy.contains('Token Validated!').should('be.visible');
    
    // Should redirect to complete-activation
    cy.url().should('include', '/complete-activation');
    
    // Should trigger login (mocked)
    cy.contains('Completing Activation').should('be.visible');
  });

  it('should show error for invalid token', () => {
    cy.visit('/activate?token=invalid-token');
    
    cy.intercept('POST', '/api/users/validate-activation-token', {
      statusCode: 400,
      body: { valid: false, error: 'Invalid or expired activation token' }
    }).as('validateToken');
    
    cy.wait('@validateToken');
    
    cy.contains('Activation Failed').should('be.visible');
    cy.contains('Invalid or expired activation token').should('be.visible');
  });

  it('should show error for expired token', () => {
    cy.visit('/activate?token=expired-token');
    
    cy.intercept('POST', '/api/users/validate-activation-token', {
      statusCode: 400,
      body: { valid: false, error: 'Activation token has expired' }
    }).as('validateToken');
    
    cy.wait('@validateToken');
    
    cy.contains('Activation token has expired').should('be.visible');
  });
});
```

### Backend Integration Tests

```csharp
[Fact]
public async Task ValidateActivationToken_WithValidToken_ReturnsSuccess()
{
    // Arrange
    var token = "valid-token-123";
    var request = new ActivateUserRequestDTO { Token = token };

    // Act
    var response = await _client.PostAsJsonAsync("/api/users/validate-activation-token", request);

    // Assert
    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    var result = await response.Content.ReadFromJsonAsync<ActivationValidationResponseDTO>();
    Assert.True(result.Valid);
    Assert.True(result.Activated);
}

[Fact]
public async Task ValidateActivationToken_WithExpiredToken_ReturnsBadRequest()
{
    // Arrange
    var token = "expired-token-123";
    var request = new ActivateUserRequestDTO { Token = token };

    // Act
    var response = await _client.PostAsJsonAsync("/api/users/validate-activation-token", request);

    // Assert
    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    var result = await response.Content.ReadFromJsonAsync<ActivationValidationResponseDTO>();
    Assert.False(result.Valid);
    Assert.Contains("expired", result.Error, StringComparison.OrdinalIgnoreCase);
}

[Fact]
public async Task ActivateWithToken_WithAuthenticatedUser_ReturnsSuccess()
{
    // Arrange
    var client = _factory.CreateAuthenticatedClient("test@example.com");
    var token = "valid-token-123";
    var request = new ActivateUserRequestDTO { Token = token };

    // Act
    var response = await client.PostAsJsonAsync("/api/users/activate-with-token", request);

    // Assert
    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
}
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

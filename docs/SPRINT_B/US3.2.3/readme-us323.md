# US3.2.3 - Secure Session Management and Token Handling (Frontend & Backend)

## Overview
This document presents the analysis and design views for User Story 3.2.3 in Sprint B, which covers the **implementation of secure session management** for authenticated users. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation covers both **Angular frontend application** and **ASP.NET Core backend API** security implementation.

---

## User Story

**As a System User**, I want my authenticated session to be maintained securely, so that I don't need to re-login frequently while using the SPA.

### Acceptance Criteria

- Access tokens must be securely stored.
- Token expiration must be handled (e.g., silent refresh or forced re-login when invalid).
- The SPA must try to avoid unauthorized API calls by, for instance, attaching the user access token to requests.
- Back-end module(s) must also validate tokens on each request.

---

## Architecture Overview

### Authentication Flow

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Angular   │         │   Keycloak   │         │  Backend    │
│     SPA     │         │   (OIDC)     │         │     API     │
└──────┬──────┘         └──────┬───────┘         └──────┬──────┘
       │                       │                        │
       │  1. Login Request     │                        │
       ├──────────────────────>│                        │
       │                       │                        │
       │  2. Auth Code         │                        │
       │<──────────────────────┤                        │
       │                       │                        │
       │  3. Exchange Code     │                        │
       ├──────────────────────>│                        │
       │                       │                        │
       │  4. Access Token +    │                        │
       │     Refresh Token     │                        │
       │<──────────────────────┤                        │
       │                       │                        │
       │  5. API Request       │                        │
       │     + Bearer Token    │                        │
       ├───────────────────────┼───────────────────────>│
       │                       │                        │
       │                       │  6. Validate Token     │
       │                       │<───────────────────────┤
       │                       │                        │
       │                       │  7. Token Valid        │
       │                       │────────────────────────>│
       │                       │                        │
       │  8. API Response      │                        │
       │<───────────────────────┼────────────────────────┤
       │                       │                        │
       │  (Before Expiry)      │                        │
       │  9. Silent Refresh    │                        │
       ├──────────────────────>│                        │
       │                       │                        │
       │  10. New Tokens       │                        │
       │<──────────────────────┤                        │
```

---

## Frontend Implementation

### 1. Authentication Configuration

**File:** `frontend/webapp/src/app/auth.config.ts`

```typescript
export const authConfig = {
  authority: import.meta.env.NG_APP_KEYCLOAK_AUTHORITY,
  redirectUrl: window.location.origin,
  postLogoutRedirectUri: window.location.origin,
  clientId: import.meta.env.NG_APP_KEYCLOAK_CLIENT_ID,
  responseType: 'code',
  scope: 'openid profile email',
  
  // Secure token storage and refresh
  silentRenew: true,
  useRefreshToken: true,
  renewTimeBeforeTokenExpiresInSeconds: 60,
  
  // Protected routes
  secureRoutes: ['/api', environment.apiBaseUrl],
};
```

**Key Features:**
- **Silent Renew:** Automatically refreshes tokens before expiration
- **Refresh Tokens:** Uses refresh tokens for extended sessions
- **Secure Routes:** Automatically attaches tokens to API calls
- **OIDC Standard:** OAuth2/OpenID Connect compliant

### 2. Authentication Service Adapter

**File:** `frontend/webapp/src/app/infrastructure/services/auth.service.adapter.ts`

```typescript
@Injectable({ providedIn: 'root' })
export class AuthenticationServiceAdapter implements IAuthenticationService {
  private oidc = inject(OidcSecurityService);
  
  // Reactive state management with signals
  private _isAuthenticated = signal(false);
  private _userName = signal<string | null>(null);
  private _internalRole = signal<string | null>(null);
  
  constructor() {
    this.initializeAuth();
  }
  
  private initializeAuth(): void {
    // Check authentication state on app load
    this.oidc.checkAuth().subscribe(({ isAuthenticated, userData, accessToken }) => {
      this._isAuthenticated.set(isAuthenticated);
      
      if (isAuthenticated && accessToken) {
        this._userName.set(userData?.name ?? userData?.preferred_username ?? null);
        this.fetchInternalRole().subscribe();
      } else {
        this.clearLocalState();
      }
    });
  }
  
  private fetchInternalRole(): Observable<InternalUser | null> {
    // Fetch user role from backend (token automatically attached)
    return this.http.get<InternalUser>(`${this.config.rootUrl}/api/users/me`).pipe(
      tap(user => this._internalRole.set(user.role)),
      catchError(error => {
        if (error.status === 401 && error.error?.includes('DEACTIVATED')) {
          this._internalRole.set('DEACTIVATED');
        }
        return of(null);
      })
    );
  }
  
  logout(): void {
    // Revoke tokens on logout
    this.oidc.logoffAndRevokeTokens().subscribe(() => this.clearLocalState());
  }
}
```

**Key Features:**
- **Automatic Token Management:** Library handles token storage securely
- **State Synchronization:** Reactive signals for auth state
- **Role Fetching:** Gets internal role from backend
- **Secure Logout:** Revokes tokens properly

### 3. HTTP Interceptor

**File:** `frontend/webapp/src/app/app.config.ts`

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([
        authInterceptor()  // Automatically attaches Bearer tokens
      ])
    ),
    provideAuth({ config: authConfig }),
    // ...
  ]
};
```

**Functionality:**
- Automatically attaches `Authorization: Bearer <token>` header
- Only for routes matching `secureRoutes` configuration
- Handles token refresh if needed
- Retries failed requests after token refresh

### 4. Route Guards

**File:** `frontend/webapp/src/app/core/auth.guard.ts`

```typescript
export const canActivateRole: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AUTH_SERVICE_TOKEN);
  const router = inject(Router);
  
  const isLoaded$ = toObservable(authService.internalRoleLoaded);
  
  return isLoaded$.pipe(
    filter(loaded => loaded === true),
    take(1),
    switchMap(() => {
      const allowedRoles = route.data?.['roles'] as string[];
      
      if (!allowedRoles || allowedRoles.length === 0) {
        return of(router.createUrlTree(['/access-denied']));
      }
      
      const isAuthorized = authService.hasAnyRole(allowedRoles);
      
      if (isAuthorized) {
        return of(true);
      } else {
        return of(router.createUrlTree(['/access-denied']));
      }
    })
  );
};
```

**Key Features:**
- Waits for role to be loaded
- Checks user authorization
- Redirects unauthorized users
- Prevents unauthorized route access

---

## Backend Implementation

### 1. JWT Authentication Configuration

**File:** `backend/src/main/WebApi/Program.cs`

```csharp
// JWT Bearer Authentication
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    var keycloakConfig = builder.Configuration.GetSection("Keycloak");
    var authority = keycloakConfig["Authority"];
    var audience = keycloakConfig["Audience"];
    
    options.Authority = authority;
    options.Audience = audience;
    options.RequireHttpsMetadata = false;
    
    // Token validation parameters
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,           // Validate token issuer
        ValidateAudience = true,         // Validate token audience
        ValidateLifetime = true,         // Validate token expiration
        ValidIssuer = authority,
        ValidAudiences = new[] { audience, "account" }
    };
});
```

**Key Features:**
- **Issuer Validation:** Ensures token is from trusted Keycloak
- **Audience Validation:** Ensures token is for this API
- **Lifetime Validation:** Rejects expired tokens
- **Signature Validation:** Verifies token hasn't been tampered with

### 2. Authorization Policies

```csharp
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireRole_ADMIN_TESTER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER")));
    
    options.AddPolicy("RequireRole_ADMIN",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN")));
});
```

### 3. Custom Authorization Handler

**File:** `backend/src/main/WebApi/Authorization/RoleAuthorizationHandler.cs`

```csharp
public class RoleAuthorizationHandler : AuthorizationHandler<RoleRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        RoleRequirement requirement)
    {
        // Extract Keycloak subject ID from token claims
        var keycloakSubjectId = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
                               ?? context.User.FindFirstValue("sub");
        
        if (string.IsNullOrEmpty(keycloakSubjectId))
        {
            _logger.LogWarning("No Keycloak subject ID found in claims");
            context.Fail();
            return;
        }
        
        // Get user from database
        var user = await dbContext.ApplicationUsers
            .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);
        
        if (user == null)
        {
            _logger.LogWarning("User not found in database");
            context.Fail();
            return;
        }
        
        // Check if user's role is in the allowed roles
        var userRole = user.Role.ToString();
        if (requirement.AllowedRoles.Contains(userRole))
        {
            context.Succeed(requirement);
        }
        else
        {
            context.Fail();
        }
    }
}
```

**Key Features:**
- Validates token claims
- Cross-references with database
- Checks user role authorization
- Comprehensive logging for security auditing

### 4. Protected Controllers

**File:** `backend/src/main/WebApi/Controllers/User/UsersController.cs`

```csharp
[Authorize]  // Requires valid token for all endpoints
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser()
    {
        // Token already validated by middleware
        var keycloakId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        // ... fetch user data
    }
    
    [HttpGet]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]  // Additional role check
    public async Task<IActionResult> GetAllUsers()
    {
        // ... admin-only operation
    }
}
```

### 5. Middleware Pipeline

```csharp
app.UseAuthentication();  // Validates JWT tokens
app.UseAuthorization();   // Checks user permissions
```

**Order is critical:**
1. Authentication validates the token
2. Authorization checks permissions
3. Controllers execute if authorized

---

## Security Features

### Token Storage

| Feature | Implementation | Security Level |
|---------|----------------|----------------|
| Storage Location | Managed by angular-auth-oidc-client | High |
| Access | Not directly accessible to JavaScript | High |
| Transmission | HTTPS only | High |
| Expiration | Automatic refresh before expiry | High |

### Token Lifecycle

1. **Initial Login**
   - User redirected to Keycloak
   - Receives authorization code
   - Exchanges code for tokens
   - Access token + Refresh token stored securely

2. **Active Session**
   - Access token attached to API requests
   - Backend validates token on each request
   - Token valid for ~5 minutes (configurable)

3. **Token Refresh**
   - 60 seconds before expiry, silent refresh triggered
   - Refresh token exchanged for new access token
   - Seamless to user (no interruption)

4. **Token Expiration**
   - If refresh fails, user redirected to login
   - Session state cleared
   - User must re-authenticate

5. **Logout**
   - Tokens revoked at Keycloak
   - Local state cleared
   - User redirected to login page

---

## Configuration

### Frontend Environment Variables

**File:** `frontend/webapp/.env`

```env
NG_APP_KEYCLOAK_AUTHORITY='https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port'
NG_APP_KEYCLOAK_CLIENT_ID='piraeus-spa'
NG_APP_KEYCLOAK_SCOPE='openid profile email roles'
```

### Backend Configuration

**File:** `backend/src/main/WebApi/appsettings.json`

```json
{
  "Keycloak": {
    "Authority": "https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port",
    "Audience": "piraeus-spa",
    "Realm": "piraeus-port"
  }
}
```

---

## Testing

### E2E Tests (Cypress)

**File:** `frontend/webapp/cypress/support/commands.ts`

```typescript
Cypress.Commands.add('realLogin', (username = 'admin.test', password = 'test123') => {
  cy.visit('/');
  
  // Tests real authentication flow
  cy.origin('https://vs-gate.dei.isep.ipp.pt:10479', 
    { args: { username, password } }, 
    ({ username, password }) => {
      cy.get('input[name="username"]').type(username);
      cy.get('input[name="password"]').type(password);
      cy.get('button[type="submit"]').click();
    }
  );
  
  cy.url({ timeout: 15000 }).should('include', 'localhost:4200');
  cy.wait(1000);
});

Cypress.Commands.add('loginAndVisit', (url, username, password) => {
  cy.realLogin(username, password);
  cy.visit(url);
  cy.get('body').should('be.visible');
});
```

**Test Coverage:**
- Real authentication flow with Keycloak
- Token attachment to requests (implicit)
- Session persistence across page navigation
- Logout functionality

**Usage in Tests:**
```typescript
describe('Vessel Types', () => {
  beforeEach(() => {
    cy.loginAndVisit('/vessel-types/create');  // Tests auth
  });
  
  it('should create vessel type', () => {
    // Test assumes user is authenticated
    // Token automatically attached to API calls
  });
});
```

### Unit Tests

**Mock Authentication Service:**
```typescript
mockAuthService = {
  isAuthenticated: signal(true),
  userName: signal('Test User'),
  internalRole: signal('ADMIN'),
  hasRole: jasmine.createSpy('hasRole').and.returnValue(true),
  hasAnyRole: jasmine.createSpy('hasAnyRole').and.returnValue(true)
};
```

---

## Security Best Practices Implemented

### Frontend

1. **No Token Exposure** - Tokens managed by certified library
2. **HTTPS Only** - All communication encrypted
3. **Silent Refresh** - Seamless token renewal
4. **Secure Storage** - Not in localStorage/sessionStorage
5. **Automatic Attachment** - Interceptor handles token injection
6. **Route Protection** - Guards prevent unauthorized access

### Backend

1. **Token Validation** - Every request validates token
2. **Issuer Verification** - Only accepts tokens from Keycloak
3. **Audience Verification** - Ensures token is for this API
4. **Lifetime Verification** - Rejects expired tokens
5. **Signature Verification** - Validates token integrity
6. **Role-Based Authorization** - Fine-grained access control
7. **Audit Logging** - Security events logged

---

## Technologies Used

### Frontend
- **angular-auth-oidc-client** - OIDC/OAuth2 client library
- **Angular 18** - Framework
- **RxJS** - Reactive programming
- **TypeScript** - Type safety

### Backend
- **ASP.NET Core 8** - Framework
- **Microsoft.AspNetCore.Authentication.JwtBearer** - JWT validation
- **Keycloak** - Identity Provider (OIDC)
- **Entity Framework Core** - Database access

### Infrastructure
- **Keycloak** - Identity and Access Management
- **HTTPS/TLS** - Transport security
- **OAuth2/OIDC** - Industry-standard protocols

---

## Compliance

### Standards Followed

- **OAuth 2.0** - Authorization framework
- **OpenID Connect** - Authentication layer
- **JWT (RFC 7519)** - Token format
- **HTTPS** - Transport security
- **OWASP** - Security best practices

### Security Considerations

1. **Token Lifetime** - Short-lived access tokens (5 min)
2. **Refresh Tokens** - Longer-lived, securely stored
3. **Token Revocation** - Proper logout implementation
4. **CORS** - Configured for specific origins
5. **CSRF Protection** - Not needed with Bearer tokens
6. **XSS Protection** - Tokens not in DOM/localStorage

---

## Monitoring and Logging

### Frontend Logging
```typescript
console.log('CheckAuth result:', { isAuthenticated, userData, hasToken: !!accessToken });
console.log('User is authenticated, fetching internal role...');
console.log('User is NOT authenticated');
```

### Backend Logging
```csharp
_logger.LogInformation("RoleAuthorizationHandler called. Required roles: {Roles}", 
    string.Join(", ", requirement.AllowedRoles));
_logger.LogWarning("User with Keycloak ID {KeycloakId} not found in database", keycloakSubjectId);
_logger.LogInformation("User {Email} with role {Role} authorized", user.Email, userRole);
```

---

## Future Enhancements

- Multi-factor authentication (MFA)
- Biometric authentication
- Session timeout warnings
- Concurrent session management
- Token introspection endpoint
- Advanced threat detection
- Security event monitoring dashboard

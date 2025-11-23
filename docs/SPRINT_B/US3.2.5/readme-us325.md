# US3.2.5 - User Role Assignment and Activation Management (Frontend & Backend)

## Overview
This document presents the analysis and design views for User Story 3.2.5 in Sprint B, which covers the **implementation of user role assignment and activation management** for the port management system. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation covers both **Angular frontend application** and **ASP.NET Core backend API** user management implementation.

---

## User Story

**As an Administrator**, I want to assign (or update) the internal role(s) of a given user, so that they can access only the features appropriate to their responsibilities.

### Acceptance Criteria

- Users are identified by IAM-provided attributes (userId, email, name).
- When authorizing a user for the first time:
  - A unique activation link is sent to their email.
  - By default, the users are set to a "deactivated" status.
- Internal roles determine system access level.
- Administrators can create new users with assigned roles.
- Administrators can update existing user roles.
- Administrators can activate/deactivate user accounts.
- Administrators can resend activation emails.
- Users must activate their account via email link before accessing the system.

---

## Architecture Overview

### User Management Flow

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐         ┌─────────────┐
│   Admin     │         │   Backend    │         │  Database   │         │   Email     │
│   (SPA)     │         │     API      │         │             │         │   Service   │
└──────┬──────┘         └──────┬───────┘         └──────┬──────┘         └──────┬──────┘
       │                       │                        │                        │
       │  1. Create User       │                        │                        │
       │     (Email, Name,     │                        │                        │
       │      Role)            │                        │                        │
       ├──────────────────────>│                        │                        │
       │                       │                        │                        │
       │                       │  2. Validate & Store   │                        │
       │                       │     User               │                        │
       │                       ├───────────────────────>│                        │
       │                       │                        │                        │
       │                       │  3. Generate Token     │                        │
       │                       │<───────────────────────┤                        │
       │                       │                        │                        │
       │                       │  4. Send Activation    │                        │
       │                       │     Email              │                        │
       │                       ├────────────────────────┼───────────────────────>│
       │                       │                        │                        │
       │  5. User Created      │                        │                        │
       │<──────────────────────┤                        │                        │
       │                       │                        │                        │
       │                       │  6. User Clicks Link   │                        │
       │                       │<───────────────────────┼────────────────────────┤
       │                       │                        │                        │
       │                       │  7. Validate Token &   │                        │
       │                       │     Activate User      │                        │
       │                       ├───────────────────────>│                        │
       │                       │                        │                        │
       │                       │  8. Status = ACTIVE    │                        │
       │                       │<───────────────────────┤                        │
       │                       │                        │                        │
       │                       │                        │                        │
       │  9. Role Updated      │                        │                        │
       │<──────────────────────┤                        │                        │
```

---

## Frontend Implementation

### 1. Users Service

**File:** `frontend/webapp/src/app/core/services/users.service.ts`

```typescript
export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
  createdAt?: string;
}

export interface UserUpdateDto {
  name?: string;
  email?: string;
  role?: string;
  status?: string;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Get all users (admin only)
   */
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.config.rootUrl}/api/users`);
  }

  /**
   * Get user by ID
   */
  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${this.config.rootUrl}/api/users/${id}`);
  }

  /**
   * Get current user info
   */
  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.config.rootUrl}/api/users/me`);
  }

  /**
   * Update user (including role)
   */
  updateUser(id: string, data: UserUpdateDto): Observable<User> {
    return this.http.put<User>(`${this.config.rootUrl}/api/users/${id}`, data);
  }

  /**
   * Delete user
   */
  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.config.rootUrl}/api/users/${id}`);
  }

  /**
   * Search users by criteria
   */
  searchUsers(params: {
    name?: string;
    email?: string;
    role?: string;
    status?: string;
  }): Observable<User[]> {
    return this.http.get<User[]>(`${this.config.rootUrl}/api/users/search`, { params });
  }

  /**
   * Activate a deactivated user
   */
  activateUser(id: string): Observable<User> {
    return this.http.patch<User>(`${this.config.rootUrl}/api/users/${id}/activate`, {});
  }

  /**
   * Deactivate a user
   */
  deactivateUser(id: string): Observable<User> {
    return this.http.patch<User>(`${this.config.rootUrl}/api/users/${id}/deactivate`, {});
  }

  /**
   * Create a new user (admin only)
   */
  createUser(data: { email: string; name: string; role: string }): Observable<User> {
    return this.http.post<User>(`${this.config.rootUrl}/api/users`, data);
  }

  /**
   * Resend activation email to a user
   */
  async resendActivationEmail(email: string): Promise<void> {
    await this.http.post<void>(`${this.config.rootUrl}/api/users/resend-activation`, { email }).toPromise();
  }
}
```

**Key Features:**
- **Complete CRUD Operations:** Create, read, update, delete users
- **Role Management:** Update user roles
- **Status Management:** Activate/deactivate users
- **Search Functionality:** Filter users by multiple criteria
- **Activation Management:** Resend activation emails

### 2. Admin Menu Component

**File:** `frontend/webapp/src/app/features/admin/admin-menu.ts`

```typescript
@Component({
  selector: 'app-admin-menu',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterOutlet,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './admin-menu.html',
  styleUrls: ['./admin-menu.scss']
})
export class AdminMenu {
  t = inject(TranslationService);
  private router = inject(Router);

  isRootRoute = signal(this.checkIsRootRoute(this.router.url));

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      this.isRootRoute.set(this.checkIsRootRoute(event.urlAfterRedirects));
    });
  }

  private checkIsRootRoute(url: string): boolean {
    return url === '/admin' || url === '/admin/';
  }
}
```

**Template:** `frontend/webapp/src/app/features/admin/admin-menu.html`

```html
@if (isRootRoute()) {
  <div class="card-menu-grid">
    <mat-card class="menu-card">
      <mat-card-header>
        <mat-icon mat-card-avatar>search</mat-icon>
        <mat-card-title>{{ t.t('search_users') }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>{{ t.t('users_search_desc') }}</p>
      </mat-card-content>
      <mat-card-actions>
        <a mat-stroked-button color="primary" [routerLink]="['./search-users']">
          {{ t.t('select_option') }}
        </a>
      </mat-card-actions>
    </mat-card>

    <mat-card class="menu-card">
      <mat-card-header>
        <mat-icon mat-card-avatar>person_add</mat-icon>
        <mat-card-title>{{ t.t('create_user') }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>{{ t.t('create_user_desc') }}</p>
      </mat-card-content>
      <mat-card-actions>
        <a mat-stroked-button color="primary" [routerLink]="['./create-user']">
          {{ t.t('select_option') }}
        </a>
      </mat-card-actions>
    </mat-card>

    <mat-card class="menu-card">
      <mat-card-header>
        <mat-icon mat-card-avatar>admin_panel_settings</mat-icon>
        <mat-card-title>{{ t.t('change_user_role') }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>{{ t.t('change_user_role_desc') }}</p>
      </mat-card-content>
      <mat-card-actions>
        <a mat-stroked-button color="primary" [routerLink]="['./change-role']">
          {{ t.t('select_option') }}
        </a>
      </mat-card-actions>
    </mat-card>

    <mat-card class="menu-card">
      <mat-card-header>
        <mat-icon mat-card-avatar>email</mat-icon>
        <mat-card-title>{{ t.t('resend_activation') }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>{{ t.t('resend_activation_desc') }}</p>
      </mat-card-content>
      <mat-card-actions>
        <a mat-stroked-button color="primary" [routerLink]="['./resend-activation']">
          {{ t.t('select_option') }}
        </a>
      </mat-card-actions>
    </mat-card>
  </div>
}

<router-outlet></router-outlet>
```

**Key Features:**
- **Card-Based Menu:** User-friendly navigation
- **Internationalization:** Multi-language support
- **Nested Routing:** Child routes for each admin function

### 3. Search Users Component

**File:** `frontend/webapp/src/app/features/admin/search-users/search-users.ts`

```typescript
@Component({
  selector: 'app-search-users',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatSelectModule,
    MatTooltipModule
  ],
  templateUrl: './search-users.html',
  styleUrls: ['./search-users.scss']
})
export class SearchUsers {
  private fb = inject(FormBuilder);
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  searchForm = this.fb.group({
    nameFilter: [''],
    emailFilter: [''],
    roleFilter: ['']
  });

  loading = signal(false);
  results = signal<User[]>([]);
  searched = signal(false);

  displayedColumns: string[] = ['name', 'email', 'role', 'actions'];

  availableRoles = [
    'ADMIN',
    'PORT_AUTHORITY_OFFICER',
    'LOGISTICS_OPERATOR',
    'SHIPPING_AGENT_REPRESENTATIVE',
    'GUEST',
    'DEACTIVATED'
  ];

  onSearch(): void {
    this.loading.set(true);
    this.results.set([]);
    this.searched.set(true);

    this.usersService.getAllUsers().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data: User[]) => {
        let filtered = data;

        // Client-side filtering
        const nameFilter = this.searchForm.value.nameFilter?.toLowerCase().trim();
        const emailFilter = this.searchForm.value.emailFilter?.toLowerCase().trim();
        const roleFilter = this.searchForm.value.roleFilter;

        if (nameFilter) {
          filtered = filtered.filter(user =>
            user.name?.toLowerCase().includes(nameFilter)
          );
        }

        if (emailFilter) {
          filtered = filtered.filter(user =>
            user.email?.toLowerCase().includes(emailFilter)
          );
        }

        if (roleFilter) {
          filtered = filtered.filter(user =>
            user.role === roleFilter
          );
        }

        this.results.set(filtered);
      },
      error: (err: any) => {
        console.error('Error searching users:', err);
      }
    });
  }

  onClear(): void {
    this.searchForm.reset();
    this.results.set([]);
    this.searched.set(false);
  }

  getRoleColor(role: string): string {
    const roleColors: { [key: string]: string } = {
      'ADMIN': 'warn',
      'PORT_AUTHORITY_OFFICER': 'primary',
      'LOGISTICS_OPERATOR': 'accent',
      'SHIPPING_AGENT_REPRESENTATIVE': 'primary',
      'GUEST': '',
      'DEACTIVATED': ''
    };
    return roleColors[role] || '';
  }
}
```

**Key Features:**
- **Multi-Criteria Search:** Filter by name, email, and role
- **Client-Side Filtering:** Fast, responsive filtering
- **Material Design:** Modern UI with Angular Material
- **Role-Based Styling:** Visual distinction between roles

### 4. List Users Component

**File:** `frontend/webapp/src/app/features/admin/list-users/list-users.ts`

```typescript
@Component({
  selector: 'app-list-users',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule
  ],
  templateUrl: './list-users.html',
  styleUrls: ['./list-users.scss']
})
export class ListUsers implements OnInit {
  private usersService = inject(UsersService);
  t = inject(TranslationService);

  loading = signal(false);
  users = signal<User[]>([]);
  error = signal<string | null>(null);

  displayedColumns: string[] = ['id', 'name', 'email', 'role', 'status', 'actions'];
  deletingUserId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set(null);

    this.usersService.getAllUsers().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (data: User[]) => {
        this.users.set(data);
      },
      error: (err: any) => {
        console.error('Error loading users:', err);
        this.error.set(err?.message || this.t.t('error_loading_users'));
      }
    });
  }

  deleteUser(user: User): void {
    if (!confirm(`Are you sure you want to delete user ${user.name} (${user.email})?`)) {
      return;
    }

    this.deletingUserId.set(user.id);

    this.usersService.deleteUser(user.id).pipe(
      finalize(() => this.deletingUserId.set(null))
    ).subscribe({
      next: () => {
        // Remove user from list
        this.users.set(this.users().filter(u => u.id !== user.id));
      },
      error: (err: any) => {
        console.error('Error deleting user:', err);
        alert(err?.error?.errors?.[0] || err?.error?.error || 'Failed to delete user');
      }
    });
  }

  isDeleting(userId: string): boolean {
    return this.deletingUserId() === userId;
  }

  getRoleColor(role: string): string {
    const roleColors: { [key: string]: string } = {
      'ADMIN': 'warn',
      'PORT_AUTHORITY_OFFICER': 'primary',
      'LOGISTICS_OPERATOR': 'accent',
      'SHIPPING_AGENT_REPRESENTATIVE': 'primary',
      'GUEST': '',
      'TESTER': 'accent'
    };
    return roleColors[role] || '';
  }

  getStatusColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'ACTIVE': 'primary',
      'PENDING': 'accent',
      'DEACTIVATED': 'warn'
    };
    return statusColors[status] || '';
  }
}
```

**Key Features:**
- **Complete User List:** Display all users with their details
- **Delete Functionality:** Remove users with confirmation
- **Status Indicators:** Visual status and role chips
- **Error Handling:** Graceful error display and retry

### 5. Route Configuration

**File:** `frontend/webapp/src/app/app.routes.ts`

```typescript
// Admin routes - protected by role-based guards
{
  path: 'admin',
  loadComponent: () =>
    import('./features/admin/admin-menu')
      .then(m => m.AdminMenu),
  canActivate: [canActivateRole],
  data: { roles: ['ADMIN', 'TESTER'] },  // Only ADMIN and TESTER can access
  children: [
    {
      path: 'list-users',
      loadComponent: () =>
        import('./features/admin/list-users/list-users')
          .then(m => m.ListUsers)
    },
    {
      path: 'search-users',
      loadComponent: () =>
        import('./features/admin/search-users/search-users')
          .then(m => m.SearchUsers)
    },
    {
      path: 'create-user',
      loadComponent: () =>
        import('./features/admin/create-user/create-user')
          .then(m => m.CreateUser)
    },
    {
      path: 'change-role',
      loadComponent: () =>
        import('./features/admin/change-role/change-role')
          .then(m => m.ChangeRole)
    },
    {
      path: 'resend-activation',
      loadComponent: () =>
        import('./features/admin/resend-activation/resend-activation')
          .then(m => m.ResendActivation)
    }
  ]
},

// Activation route (outside layout to validate token before auth)
{
  path: 'activate',
  loadComponent: () =>
    import('./features/activate/activate.component')
      .then(m => m.ActivateComponent)
},

// Complete activation (authenticated)
{
  path: 'complete-activation',
  loadComponent: () =>
    import('./features/activate/complete-activation.component')
      .then(m => m.CompleteActivationComponent)
}
```

**Key Features:**
- **Role-Based Protection:** Admin routes require ADMIN or TESTER role
- **Lazy Loading:** Components loaded on demand
- **Hierarchical Structure:** Parent route protects all children
- **Public Activation:** Activation route accessible without authentication

---

## Backend Implementation

### 1. User Entity and Enumerations

**File:** `backend/src/main/DataModel/Model/User/ApplicationUser.cs`

```csharp
public class ApplicationUser
{
    public Guid Id { get; set; }
    public string Email { get; set; }
    public string Name { get; set; }
    public string KeycloakSubjectId { get; set; }
    public UserRole Role { get; set; }
    public UserStatus Status { get; set; }
    public string? ActivationToken { get; set; }
    public DateTime? ActivationTokenExpiry { get; set; }
}

public enum UserRole
{
    ADMIN,
    PORT_AUTHORITY_OFFICER,
    LOGISTICS_OPERATOR,
    SHIPPING_AGENT_REPRESENTATIVE,
    GUEST,
    TESTER
}

public enum UserStatus
{
    ACTIVE,
    DEACTIVATED,
    PENDING_ACTIVATION
}
```

**Key Features:**
- **IAM Integration:** KeycloakSubjectId links to external identity provider
- **Role-Based Access:** UserRole determines system permissions
- **Status Management:** UserStatus tracks account activation state
- **Activation Token:** Secure token for email-based activation

### 2. Data Transfer Objects (DTOs)

**File:** `backend/src/main/Application/DTO/User/CreateUserDTO.cs`

```csharp
public class CreateUserDTO
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = string.Empty;
}
```

**File:** `backend/src/main/Application/DTO/User/UpdateUserDTO.cs`

```csharp
public class UpdateUserDTO
{
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Role { get; set; }
    public string? Status { get; set; }
}
```

**Key Features:**
- **Validation Attributes:** Built-in validation for required fields and email format
- **Flexible Updates:** Optional fields allow partial updates
- **Role Assignment:** Role specified as string for flexibility

### 4. Users Controller

**File:** `backend/src/main/WebApi/Controllers/User/UsersController.cs`

```csharp
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly ILogger<UsersController> _logger;

    public UsersController(IUserService userService, ILogger<UsersController> logger)
    {
        _userService = userService;
        _logger = logger;
    }
    
    // Get current user info
    [HttpGet("me")]
    public async Task<IActionResult> GetMe()
    {
        var keycloakSubjectId = User.FindFirstValue(ClaimTypes.NameIdentifier) 
                                ?? User.FindFirstValue("sub");
        var email = User.FindFirstValue(ClaimTypes.Email) 
                    ?? User.FindFirstValue("email");

        if (string.IsNullOrEmpty(keycloakSubjectId) || string.IsNullOrEmpty(email))
        {
            return BadRequest(new { error = "Invalid token. Missing 'sub' or 'email' claims." });
        }

        var userDto = await _userService.GetCurrentUserAsync(keycloakSubjectId, email);

        if (userDto == null)
        {
            return Unauthorized(new { error = "User not registered in the system" });
        }

        return Ok(userDto);
    }

    // Get all users (ADMIN or TESTER only)
    [HttpGet]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(users);
    }
    
    // Create new user (ADMIN only)
    [HttpPost]
    [Authorize(Policy = "RequireRole_ADMIN")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserDTO createDto)
    {
        var errors = new List<string>();
        var newUser = await _userService.CreateUserAsync(createDto, errors);

        if (errors.Count > 0)
        {
            return BadRequest(new { errors });
        }

        if (newUser == null)
        {
            return BadRequest(new { error = "Failed to create user" });
        }

        return CreatedAtAction(nameof(GetUserById), new { id = newUser.Id }, newUser);
    }
    
    // Update user (ADMIN or TESTER)
    [HttpPut("{id}")]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
    public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateUserDTO updateDto)
    {
        var errors = new List<string>();
        var updatedUser = await _userService.UpdateUserAsync(id, updateDto, errors);

        if (errors.Count > 0)
        {
            return BadRequest(new { errors });
        }

        if (updatedUser == null)
        {
            return NotFound(new { error = "User not found" });
        }

        return Ok(updatedUser);
    }
    
    // Delete user (ADMIN only)
    [HttpDelete("{id}")]
    [Authorize(Policy = "RequireRole_ADMIN")]
    public async Task<IActionResult> DeleteUser(Guid id)
    {
        var errors = new List<string>();
        var currentUserId = await GetCurrentUserIdAsync();
        
        if (currentUserId == Guid.Empty)
        {
            return Unauthorized(new { error = "Unable to identify current user" });
        }

        var success = await _userService.DeleteUserAsync(id, currentUserId, errors);

        if (errors.Count > 0)
        {
            return BadRequest(new { errors });
        }

        if (!success)
        {
            return NotFound(new { error = "User not found" });
        }

        return NoContent();
    }

    // Search users (ADMIN or TESTER)
    [HttpGet("search")]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
    public async Task<IActionResult> SearchUsers(
        [FromQuery] string? name,
        [FromQuery] string? email,
        [FromQuery] string? role,
        [FromQuery] string? status)
    {
        var users = await _userService.SearchUsersAsync(name, email, role, status);
        return Ok(users);
    }
    
    // Validate and activate user with token (Public endpoint)
    [HttpPost("validate-activation-token")]
    [AllowAnonymous]
    public async Task<IActionResult> ValidateActivationToken([FromBody] ActivateUserRequestDTO activateDto)
    {
        var errors = new List<string>();
        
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

        // Activate the user immediately
        var activatedUser = await _userService.ActivateUserWithTokenPublicAsync(activateDto.Token, errors);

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
    
    // Resend activation email (ADMIN only)
    [HttpPost("resend-activation")]
    [Authorize(Policy = "RequireRole_ADMIN")]
    public async Task<IActionResult> ResendActivationEmail([FromBody] ResendActivationRequestDTO request)
    {
        var errors = new List<string>();
        var success = await _userService.ResendActivationEmailAsync(request.Email, errors);

        if (!success)
        {
            return BadRequest(new { errors });
        }

        return Ok(new { message = "Activation email sent successfully" });
    }
}
```

**Key Features:**
- **Role-Based Authorization:** Different policies for different endpoints
- **Public Activation:** Token validation accessible without authentication
- **Comprehensive CRUD:** Full user management API
- **Error Handling:** Detailed error responses
- **Security:** Self-protection, token validation

### 4. Role Requirement

**File:** `backend/src/main/WebApi/Authorization/RoleRequirement.cs`

```csharp
public class RoleRequirement : IAuthorizationRequirement
{
    public string[] AllowedRoles { get; }
    
    public RoleRequirement(params string[] allowedRoles)
    {
        AllowedRoles = allowedRoles ?? throw new ArgumentNullException(nameof(allowedRoles));
        
        if (allowedRoles.Length == 0)
            throw new ArgumentException("At least one role must be specified", nameof(allowedRoles));
    }
}
```

### 5. Custom Authorization Handler

**File:** `backend/src/main/WebApi/Authorization/RoleAuthorizationHandler.cs`

```csharp
public class RoleAuthorizationHandler : AuthorizationHandler<RoleRequirement>
{
    private readonly ApplicationDbContext _dbContext;
    private readonly ILogger<RoleAuthorizationHandler> _logger;
    
    public RoleAuthorizationHandler(
        ApplicationDbContext dbContext,
        ILogger<RoleAuthorizationHandler> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }
    
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        RoleRequirement requirement)
    {
        _logger.LogInformation(
            "RoleAuthorizationHandler called. Required roles: {Roles}",
            string.Join(", ", requirement.AllowedRoles));
        
        // Extract Keycloak subject ID from JWT token claims
        var keycloakSubjectId = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
                               ?? context.User.FindFirstValue("sub");
        
        if (string.IsNullOrEmpty(keycloakSubjectId))
        {
            _logger.LogWarning("No Keycloak subject ID found in token claims");
            context.Fail();
            return;
        }
        
        // Query user from database
        var user = await _dbContext.ApplicationUsers
            .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);
        
        if (user == null)
        {
            _logger.LogWarning(
                "User with Keycloak ID {KeycloakId} not found in database",
                keycloakSubjectId);
            context.Fail();
            return;
        }
        
        // Check if user is active
        if (!user.Active)
        {
            _logger.LogWarning(
                "User {Email} is deactivated",
                user.Email);
            context.Fail();
            return;
        }
        
        // Check if user's role matches any of the required roles
        var userRole = user.Role.ToString();
        
        if (requirement.AllowedRoles.Contains(userRole))
        {
            _logger.LogInformation(
                "User {Email} with role {Role} authorized successfully",
                user.Email,
                userRole);
            context.Succeed(requirement);
        }
        else
        {
            _logger.LogWarning(
                "User {Email} with role {Role} not authorized. Required roles: {RequiredRoles}",
                user.Email,
                userRole,
                string.Join(", ", requirement.AllowedRoles));
            context.Fail();
        }
    }
}
```

**Key Features:**
- **Token Validation:** Extracts user ID from JWT claims
- **Database Verification:** Cross-references with stored user data
- **Active Status Check:** Ensures user account is active
- **Role Matching:** Validates user role against requirements
- **Comprehensive Logging:** Logs all authorization decisions

### 6. Protected Controllers

**File:** `backend/src/main/WebApi/Controllers/VesselTypes/VesselTypesController.cs`

```csharp
[Authorize]  // Requires authentication
[ApiController]
[Route("api/[controller]")]
public class VesselTypesController : ControllerBase
{
    [HttpPost]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]  // Only ADMIN or TESTER
    public async Task<IActionResult> CreateVesselType([FromBody] CreateVesselTypeDto dto)
    {
        // Implementation
    }
    
    [HttpGet]
    [Authorize(Policy = "RequireRole_ANY")]  // Any authenticated user
    public async Task<IActionResult> GetAllVesselTypes()
    {
        // Implementation
    }
    
    [HttpDelete("{id}")]
    [Authorize(Policy = "RequireRole_ADMIN")]  // Only ADMIN
    public async Task<IActionResult> DeleteVesselType(string id)
    {
        // Implementation
    }
}
```

**File:** `backend/src/main/WebApi/Controllers/Users/UsersController.cs`

```csharp
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    [HttpGet("me")]
    [Authorize(Policy = "RequireRole_ANY")]  // Any authenticated user can get their own data
    public async Task<IActionResult> GetCurrentUser()
    {
        var keycloakId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = await _userService.GetByKeycloakIdAsync(keycloakId);
        
        if (user == null)
            return NotFound();
            
        return Ok(new { 
            email = user.Email, 
            name = user.Name, 
            role = user.Role.ToString() 
        });
    }
    
    [HttpGet]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER")]  // Only ADMIN or TESTER can list all users
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _userService.GetAllAsync();
        return Ok(users);
    }
    
    [HttpPatch("{id}/role")]
    [Authorize(Policy = "RequireRole_ADMIN")]  // Only ADMIN can change roles
    public async Task<IActionResult> ChangeUserRole(string id, [FromBody] ChangeRoleDto dto)
    {
        await _userService.ChangeRoleAsync(id, dto.NewRole);
        return Ok();
    }
    
    [HttpPatch("{id}/deactivate")]
    [Authorize(Policy = "RequireRole_ADMIN")]  // Only ADMIN can deactivate users
    public async Task<IActionResult> DeactivateUser(string id)
    {
        await _userService.DeactivateAsync(id);
        return Ok();
    }
}
```

---

## Error Handling

### Frontend Error Responses

**Access Denied Component:**
```typescript
@Component({
  selector: 'app-access-denied',
  template: `
    <div class="access-denied">
      <h1>Access Denied</h1>
      <p>You don't have permission to access this resource.</p>
      <p>Your current role: {{ authService.internalRole() }}</p>
      <button routerLink="/home">Return to Home</button>
    </div>
  `
})
export class AccessDeniedComponent {
  authService = inject(AUTH_SERVICE_TOKEN);
}
```

### Backend Error Responses

**HTTP Status Codes:**
- **401 Unauthorized** - Missing or invalid token
- **403 Forbidden** - Valid token but insufficient permissions
- **404 Not Found** - User not found in database

**Error Response Format:**
```json
{
  "type": "https://tools.ietf.org/html/rfc7231#section-6.5.3",
  "title": "Forbidden",
  "status": 403,
  "detail": "User does not have required role",
  "traceId": "00-abc123..."
}
```

---

## Testing

### Frontend Unit Tests

**File:** `frontend/webapp/src/tests-unit/admin/change-role.spec.ts`

```typescript
describe('ChangeRole Component - Unit Tests (US3.2.5)', () => {
    let component: ChangeRole;
    let fixture: ComponentFixture<ChangeRole>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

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

        it('should initialize form with empty values', () => {
            expect(component.searchForm.value.email).toBe('');
        });

        it('should have all required roles available', () => {
            expect(component.availableRoles.length).toBeGreaterThan(0);
            expect(component.availableRoles).toContain('ADMIN');
            expect(component.availableRoles).toContain('PORT_AUTHORITY_OFFICER');
        });
    });

    describe('User Search', () => {
        it('should search user by email', (done) => {
            const mockUser = {
                id: '1',
                email: 'test@example.com',
                name: 'Test User',
                role: 'ADMIN',
                status: 'ACTIVE'
            };

            mockUsersService.searchUsers.and.returnValue(of([mockUser]));
            component.searchForm.patchValue({ email: 'test@example.com' });
            component.onSearch();

            setTimeout(() => {
                expect(component.selectedUser()).toEqual(mockUser);
                expect(component.roleForm.value.role).toBe('ADMIN');
                done();
            }, 100);
        });

        it('should handle user not found', (done) => {
            mockUsersService.searchUsers.and.returnValue(of([]));
            component.searchForm.patchValue({ email: 'notfound@example.com' });
            component.onSearch();

            setTimeout(() => {
                expect(component.error()).toBe('user_not_found');
                expect(component.selectedUser()).toBeNull();
                done();
            }, 100);
        });
    });

    describe('Role Update', () => {
        it('should update user role successfully', (done) => {
            const mockUser = {
                id: '1',
                email: 'test@example.com',
                name: 'Test User',
                role: 'ADMIN',
                status: 'ACTIVE'
            };

            component.selectedUser.set(mockUser);
            component.roleForm.patchValue({ role: 'TESTER' });

            const updatedUser = { ...mockUser, role: 'TESTER' };
            mockUsersService.updateUser.and.returnValue(of(updatedUser));

            component.onUpdateRole();

            setTimeout(() => {
                expect(mockUsersService.updateUser).toHaveBeenCalledWith('1', { role: 'TESTER' });
                expect(component.success()).toBe('role_updated_successfully');
                done();
            }, 100);
        });

        it('should handle role update error', (done) => {
            const mockUser = {
                id: '1',
                email: 'test@example.com',
                name: 'Test User',
                role: 'ADMIN',
                status: 'ACTIVE'
            };

            component.selectedUser.set(mockUser);
            component.roleForm.patchValue({ role: 'TESTER' });

            const error = {
                error: { errors: ['Failed to update role'] }
            };
            mockUsersService.updateUser.and.returnValue(throwError(() => error));

            component.onUpdateRole();

            setTimeout(() => {
                expect(component.error()).toBe('Failed to update role');
                done();
            }, 100);
        });
    });
});
```

**File:** `frontend/webapp/src/tests-unit/admin/resend-activation.spec.ts`

```typescript
describe('ResendActivation Component - Unit Tests (US3.2.5)', () => {
    let component: ResendActivation;
    let fixture: ComponentFixture<ResendActivation>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

    beforeEach(async () => {
        mockUsersService = jasmine.createSpyObj('UsersService', ['resendActivationEmail']);
        mockTranslationService = jasmine.createSpyObj('TranslationService', ['t']);
        mockTranslationService.t.and.callFake((key: string) => key);

        await TestBed.configureTestingModule({
            imports: [ResendActivation, ReactiveFormsModule],
            providers: [
                provideHttpClient(),
                FormBuilder,
                { provide: UsersService, useValue: mockUsersService },
                { provide: TranslationService, useValue: mockTranslationService },
                { provide: ActivatedRoute, useValue: {} }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ResendActivation);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Email Validation', () => {
        it('should require email field', () => {
            const emailControl = component.resendForm.get('email');
            emailControl?.setValue('');
            expect(emailControl?.hasError('required')).toBeTrue();
        });

        it('should validate email format', () => {
            const emailControl = component.resendForm.get('email');
            emailControl?.setValue('invalid-email');
            expect(emailControl?.hasError('email')).toBeTrue();
        });

        it('should accept valid email', () => {
            const emailControl = component.resendForm.get('email');
            emailControl?.setValue('valid@example.com');
            expect(emailControl?.valid).toBeTrue();
        });
    });

    describe('Resend Activation', () => {
        it('should resend activation email successfully', async () => {
            mockUsersService.resendActivationEmail.and.returnValue(Promise.resolve());
            component.resendForm.patchValue({ email: 'test@example.com' });

            await component.onResend();

            expect(mockUsersService.resendActivationEmail).toHaveBeenCalledWith('test@example.com');
            expect(component.success()).toBe('activation_email_sent');
        });

        it('should handle resend error', async () => {
            const error = { error: { errors: ['User not found'] } };
            mockUsersService.resendActivationEmail.and.returnValue(Promise.reject(error));
            component.resendForm.patchValue({ email: 'notfound@example.com' });

            await component.onResend();

            expect(component.error()).toBe('User not found');
        });

        it('should not submit with invalid form', async () => {
            component.resendForm.patchValue({ email: '' });

            await component.onResend();

            expect(mockUsersService.resendActivationEmail).not.toHaveBeenCalled();
        });
    });
});
```

**File:** `frontend/webapp/src/tests-unit/admin/search-users.spec.ts`

```typescript
describe('SearchUsers Component - Unit Tests (US3.2.5)', () => {
    let component: SearchUsers;
    let fixture: ComponentFixture<SearchUsers>;
    let mockUsersService: jasmine.SpyObj<UsersService>;
    let mockTranslationService: jasmine.SpyObj<TranslationService>;

    const mockUsers = [
        { id: '1', email: 'admin@example.com', name: 'Admin User', role: 'ADMIN', status: 'ACTIVE' },
        { id: '2', email: 'tester@example.com', name: 'Tester User', role: 'TESTER', status: 'ACTIVE' },
        { id: '3', email: 'officer@example.com', name: 'Officer User', role: 'PORT_AUTHORITY_OFFICER', status: 'ACTIVE' }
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

        mockUsersService.getAllUsers.and.returnValue(of(mockUsers));

        fixture = TestBed.createComponent(SearchUsers);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Search Functionality', () => {
        it('should search and return all users when no filters applied', (done) => {
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(3);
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
            component.searchForm.patchValue({ roleFilter: 'PORT_AUTHORITY_OFFICER' });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].role).toBe('PORT_AUTHORITY_OFFICER');
                done();
            }, 100);
        });

        it('should handle multiple filters', (done) => {
            component.searchForm.patchValue({
                nameFilter: 'User',
                roleFilter: 'ADMIN'
            });
            component.onSearch();

            setTimeout(() => {
                const results = component.results();
                expect(results.length).toBe(1);
                expect(results[0].role).toBe('ADMIN');
                done();
            }, 100);
        });
    });

    describe('Clear Functionality', () => {
        it('should clear search form', () => {
            component.searchForm.patchValue({
                nameFilter: 'test',
                emailFilter: 'test@example.com',
                roleFilter: 'ADMIN'
            });

            component.onClear();

            expect(component.searchForm.value.nameFilter).toBeNull();
            expect(component.searchForm.value.emailFilter).toBeNull();
            expect(component.searchForm.value.roleFilter).toBeNull();
        });

        it('should clear results', () => {
            component.results.set(mockUsers);
            component.onClear();

            expect(component.results().length).toBe(0);
        });
    });
});
```


### 3. User Service

**File:** `backend/src/main/Application/Services/User/UserService.cs`

The UserService implements comprehensive user management functionality:

**Key Methods:**

1. **CreateUserAsync** - Creates a new user with activation token
```csharp
public async Task<UserDTO?> CreateUserAsync(CreateUserDTO dto, List<string> errors)
{
    // Check if email already exists
    var existingUser = await _context.ApplicationUsers
        .FirstOrDefaultAsync(u => u.Email == dto.Email);

    if (existingUser != null)
    {
        errors.Add("User with this email already exists");
        return null;
    }

    // Validate role
    if (!Enum.TryParse<UserRole>(dto.Role, true, out var userRole))
    {
        errors.Add($"Invalid role: {dto.Role}");
        return null;
    }

    // Generate activation token
    var activationToken = GenerateActivationToken();

    // Create new user with DEACTIVATED status
    var newUser = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        Email = dto.Email,
        Name = dto.Name,
        Role = userRole,
        Status = UserStatus.DEACTIVATED,
        KeycloakSubjectId = string.Empty,
        ActivationToken = activationToken,
        ActivationTokenExpiry = DateTime.UtcNow.AddHours(24)
    };

    _context.ApplicationUsers.Add(newUser);
    await _context.SaveChangesAsync();

    // Send activation email
    await _emailService.SendActivationEmailAsync(newUser.Email, newUser.Name, activationToken);

    return UserDTO.ToDTO(newUser);
}
```

2. **UpdateUserAsync** - Updates user information including role
```csharp
public async Task<UserDTO?> UpdateUserAsync(Guid id, UpdateUserDTO dto, List<string> errors)
{
    var user = await _context.ApplicationUsers.FindAsync(id);

    if (user == null)
    {
        errors.Add("User not found");
        return null;
    }

    // Update name if provided
    if (!string.IsNullOrWhiteSpace(dto.Name))
    {
        user.Name = dto.Name;
    }

    // Update email if provided
    if (!string.IsNullOrWhiteSpace(dto.Email))
    {
        var emailExists = await _context.ApplicationUsers
            .AnyAsync(u => u.Email == dto.Email && u.Id != id);

        if (emailExists)
        {
            errors.Add("Email already exists");
            return null;
        }

        user.Email = dto.Email;
    }

    // Update role if provided
    if (!string.IsNullOrWhiteSpace(dto.Role))
    {
        if (Enum.TryParse<UserRole>(dto.Role, true, out var newRole))
        {
            user.Role = newRole;
            _logger.LogInformation("Updated user {UserId} role to {Role}", id, newRole);
        }
        else
        {
            errors.Add($"Invalid role: {dto.Role}");
            return null;
        }
    }

    // Update status if provided
    if (!string.IsNullOrWhiteSpace(dto.Status))
    {
        if (Enum.TryParse<UserStatus>(dto.Status, true, out var newStatus))
        {
            user.Status = newStatus;
            _logger.LogInformation("Updated user {UserId} status to {Status}", id, newStatus);
        }
        else
        {
            errors.Add($"Invalid status: {dto.Status}");
            return null;
        }
    }

    await _context.SaveChangesAsync();
    return UserDTO.ToDTO(user);
}
```

3. **ActivateUserWithTokenAsync** - Activates user account via email token
```csharp
public async Task<UserDTO?> ActivateUserWithTokenAsync(string token, string authenticatedEmail, List<string> errors)
{
    var user = await _context.ApplicationUsers
        .FirstOrDefaultAsync(u => u.ActivationToken == token);

    if (user == null)
    {
        errors.Add("Invalid activation token");
        return null;
    }

    if (user.ActivationTokenExpiry == null || user.ActivationTokenExpiry < DateTime.UtcNow)
    {
        errors.Add("Activation token has expired");
        return null;
    }

    if (user.Status == UserStatus.ACTIVE)
    {
        errors.Add("User account is already active");
        return null;
    }

    // Validate identity match
    if (!ValidateUserIdentityMatch(user, authenticatedEmail))
    {
        errors.Add("The authenticated user does not match the activation link recipient");
        return null;
    }

    // Activate user
    user.Status = UserStatus.ACTIVE;
    user.ActivationToken = null;
    user.ActivationTokenExpiry = null;

    await _context.SaveChangesAsync();

    _logger.LogInformation("User {UserId} ({Email}) activated successfully", user.Id, user.Email);

    return UserDTO.ToDTO(user);
}
```

4. **SearchUsersAsync** - Search users by multiple criteria
```csharp
public async Task<IEnumerable<UserDTO>> SearchUsersAsync(
    string? name, 
    string? email, 
    string? role, 
    string? status)
{
    var query = _context.ApplicationUsers.AsQueryable();

    // Filter by name (case-insensitive partial match)
    if (!string.IsNullOrWhiteSpace(name))
    {
        query = query.Where(u => u.Name != null && u.Name.ToLower().Contains(name.ToLower()));
    }

    // Filter by email (case-insensitive partial match)
    if (!string.IsNullOrWhiteSpace(email))
    {
        query = query.Where(u => u.Email.ToLower().Contains(email.ToLower()));
    }

    // Filter by role (exact match)
    if (!string.IsNullOrWhiteSpace(role))
    {
        if (Enum.TryParse<UserRole>(role, true, out var userRole))
        {
            query = query.Where(u => u.Role == userRole);
        }
    }

    // Filter by status (exact match)
    if (!string.IsNullOrWhiteSpace(status))
    {
        if (Enum.TryParse<UserStatus>(status, true, out var userStatus))
        {
            query = query.Where(u => u.Status == userStatus);
        }
    }

    var users = await query.ToListAsync();
    return UserDTO.ToDTO(users);
}
```

5. **ResendActivationEmailAsync** - Resend activation email
```csharp
public async Task<bool> ResendActivationEmailAsync(string email, List<string> errors)
{
    var user = await _context.ApplicationUsers
        .FirstOrDefaultAsync(u => u.Email == email);

    if (user == null)
    {
        errors.Add("User not found");
        return false;
    }

    if (user.Status == UserStatus.ACTIVE)
    {
        errors.Add("User is already active");
        return false;
    }

    // Generate new activation token
    var activationToken = GenerateActivationToken();
    user.ActivationToken = activationToken;
    user.ActivationTokenExpiry = DateTime.UtcNow.AddHours(24);

    await _context.SaveChangesAsync();

    // Send activation email
    await _emailService.SendActivationEmailAsync(user.Email, user.Name, activationToken);

    return true;
}
```

**Key Features:**
- **Comprehensive CRUD:** Full user lifecycle management
- **Role Management:** Create and update user roles
- **Activation Flow:** Token-based email activation
- **Security:** Token expiration, identity validation
- **Error Handling:** Detailed error messages
- **Audit Logging:** All operations logged
- **Self-Protection:** Prevent self-deletion/deactivation



### 5. Authorization Configuration

**File:** `backend/src/main/WebApi/Program.cs`

```csharp
// Authorization policies
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireRole_ADMIN_TESTER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER")));

    options.AddPolicy("RequireRole_ADMIN",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN")));
    
    options.AddPolicy("RequireRole_ADMIN_TESTER_LOGISTICS_OPERATOR",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER", "LOGISTICS_OPERATOR")));
    
    options.AddPolicy("RequireRole_ADMIN_TESTER_PORT_AUTHORITY_OFFICER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER", "PORT_AUTHORITY_OFFICER")));

    options.AddPolicy("RequireRole_ADMIN_PORT_AUTHORITY_OFFICER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "PORT_AUTHORITY_OFFICER")));
});

// Register custom authorization handler
builder.Services.AddScoped<IAuthorizationHandler, RoleAuthorizationHandler>();
```

**File:** `backend/src/main/WebApi/Authorization/RoleRequirement.cs`

```csharp
public class RoleRequirement : IAuthorizationRequirement
{
    public string[] AllowedRoles { get; }

    public RoleRequirement(params string[] allowedRoles)
    {
        AllowedRoles = allowedRoles;
    }
}
```

**File:** `backend/src/main/WebApi/Authorization/RoleAuthorizationHandler.cs`

```csharp
public class RoleAuthorizationHandler : AuthorizationHandler<RoleRequirement>
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<RoleAuthorizationHandler> _logger;

    public RoleAuthorizationHandler(
        IServiceProvider serviceProvider,
        ILogger<RoleAuthorizationHandler> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        RoleRequirement requirement)
    {
        _logger.LogInformation("RoleAuthorizationHandler called. Required roles: {Roles}", 
            string.Join(", ", requirement.AllowedRoles));

        // Get Keycloak subject ID from claims
        var keycloakSubjectId = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
                               ?? context.User.FindFirstValue("sub");

        if (string.IsNullOrEmpty(keycloakSubjectId))
        {
            _logger.LogWarning("No Keycloak subject ID found in claims");
            context.Fail();
            return;
        }

        // Create a scope to get the DbContext
        using var scope = _serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<PiraeusPortContext>();

        // Get user from database
        var user = await dbContext.ApplicationUsers
            .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);

        if (user == null)
        {
            _logger.LogWarning("User with Keycloak ID {KeycloakId} not found in database", keycloakSubjectId);
            context.Fail();
            return;
        }

        // Check if user's role is in the allowed roles
        var userRole = user.Role.ToString();
        if (requirement.AllowedRoles.Contains(userRole))
        {
            _logger.LogInformation("User {Email} with role {Role} authorized", user.Email, userRole);
            context.Succeed(requirement);
        }
        else
        {
            _logger.LogWarning("User {Email} with role {Role} not authorized. Required: {RequiredRoles}", 
                user.Email, userRole, string.Join(", ", requirement.AllowedRoles));
            context.Fail();
        }
    }
}
```

**Key Features:**
- **Database-Driven Authorization:** Roles stored in database, not in JWT
- **Flexible Policies:** Multiple role combinations supported
- **Comprehensive Logging:** All authorization decisions logged
- **Keycloak Integration:** Links JWT claims to database users

---

## Security Features

### Role Hierarchy

| Role | Access Level | Capabilities |
|------|-------------|--------------|
| ADMIN | Full Access | All operations including user management, role assignment |
| TESTER | Testing Access | View and test all features, limited admin functions |
| PORT_AUTHORITY_OFFICER | Port Operations | Manage docks, vessels, notifications |
| LOGISTICS_OPERATOR | Logistics | Manage resources, staff, qualifications |
| SHIPPING_AGENT_REPRESENTATIVE | Agent Operations | Create notifications, manage manifests |
| GUEST | Read-Only | View-only access to public information |

### User Status Lifecycle

```
┌─────────────────┐
│   DEACTIVATED   │  ← Initial state when user is created
└────────┬────────┘
         │
         │ Activation email sent with token
         │
         ▼
┌─────────────────┐
│ PENDING_        │  ← User clicks activation link
│ ACTIVATION      │
└────────┬────────┘
         │
         │ Token validated
         │
         ▼
┌─────────────────┐
│     ACTIVE      │  ← User can now access system
└────────┬────────┘
         │
         │ Admin deactivates
         │
         ▼
┌─────────────────┐
│   DEACTIVATED   │  ← User access revoked
└─────────────────┘
```

### Authorization Table

| Operation | ADMIN | TESTER | PORT_AUTH | LOGISTICS | SHIPPING_AGENT | GUEST |
|-----------|-------|--------|-----------|-----------|----------------|-------|
| Create User | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Update User Role | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Delete User | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| View All Users | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |
| Resend Activation | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| Manage Docks | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| Manage Resources | ✓ | ✓ | ✗ | ✓ | ✗ | ✗ |
| Create Notifications | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ |
| Review Notifications | ✓ | ✗ | ✓ | ✗ | ✗ | ✗ |

### Activation Flow Security

1. **Token Generation**
   - Cryptographically secure random token (32 bytes)
   - Base64 encoded with URL-safe characters
   - 24-hour expiration

2. **Email Delivery**
   - Unique activation link sent to user's email
   - Link contains token as query parameter
   - Email service integration for reliable delivery

3. **Token Validation**
   - Token must exist in database
   - Token must not be expired
   - User must not already be active
   - Identity verification (email match)

4. **Activation Completion**
   - Status changed from DEACTIVATED to ACTIVE
   - Token cleared from database
   - User can now authenticate and access system

### Protection Mechanisms

**Frontend:**
- Route guards prevent unauthorized navigation
- UI elements hidden based on role
- HTTP interceptor attaches authentication tokens
- Error handling for authorization failures

**Backend:**
- JWT token validation on every request
- Database role verification
- Policy-based authorization
- Audit logging of all authorization decisions
- Self-protection (cannot delete/deactivate own account)

---

## Configuration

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
    "SmtpServer": "smtp.example.com",
    "SmtpPort": 587,
    "FromAddress": "noreply@piraeusport.com",
    "FromName": "Piraeus Port System"
  }
}
```

### Frontend Environment

**File:** `frontend/webapp/.env`

```env
NG_APP_KEYCLOAK_AUTHORITY='https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port'
NG_APP_KEYCLOAK_CLIENT_ID='piraeus-spa'
NG_APP_API_BASE_URL='http://localhost:5000'
```

---

## Technologies Used

### Frontend
- **Angular 18** - Framework
- **Angular Material** - UI components
- **RxJS** - Reactive programming
- **TypeScript** - Type safety
- **angular-auth-oidc-client** - OIDC authentication

### Backend
- **ASP.NET Core 8** - Framework
- **Entity Framework Core** - ORM
- **Microsoft.AspNetCore.Authentication.JwtBearer** - JWT validation
- **Keycloak** - Identity Provider (OIDC)
- **MySQL** - Database
- **Serilog** - Logging

### Infrastructure
- **Keycloak** - Identity and Access Management
- **SMTP** - Email delivery
- **HTTPS/TLS** - Transport security

---

## Compliance and Best Practices

### Security Standards

- **OAuth 2.0** - Authorization framework
- **OpenID Connect** - Authentication layer
- **JWT (RFC 7519)** - Token format
- **HTTPS** - Transport security
- **OWASP** - Security best practices

### Implementation Best Practices

1. **Separation of Concerns**
   - DTOs for data transfer
   - Services for business logic
   - Controllers for HTTP handling
   - Authorization handlers for security

2. **Error Handling**
   - Detailed error messages
   - Proper HTTP status codes
   - Logging of all errors
   - User-friendly error display

3. **Audit Trail**
   - All user management operations logged
   - Authorization decisions logged
   - Security events tracked

4. **Data Validation**
   - Input validation on both frontend and backend
   - Email format validation
   - Role and status enum validation
   - Token expiration checks

5. **User Experience**
   - Clear feedback messages
   - Loading indicators
   - Confirmation dialogs for destructive actions
   - Internationalization support

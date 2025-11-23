# User Story Dedicated Tests

This directory contains dedicated unit tests for specific user stories.

## US3.1.4 - User Feedback and Error Handling

**Location:** `user-feedback/feedback-pattern.spec.ts`

**Test Coverage:**
- AC1: Success messages after operations (save, update, deactivate)
- AC2: Validation errors displayed near affected fields
- AC3: Loading indicators during asynchronous operations
- AC4: API errors captured and displayed in user-friendly format

**Run Tests:**
```bash
npm test -- --include='**/feedback-pattern.spec.ts'
```

**Test Scenarios:**
- Success message display and form reset
- Field-level validation (required, maxLength, email, etc.)
- Loading state management during async operations
- API error handling with different error formats
- Clear functionality

---

## US3.2.3 - Secure Session Management

**Location:** `authentication/auth.service.adapter.spec.ts`

**Test Coverage:**
- AC1: Secure token storage (tokens not exposed)
- AC2: Token expiration handling (authentication state management)
- AC3: Avoid unauthorized API calls (role fetching)
- AC4: Backend token validation (implicit through HTTP calls)

**Run Tests:**
```bash
npm test -- --include='**/auth.service.adapter.spec.ts'
```

**Test Scenarios:**
- Token storage security (no direct exposure)
- Authentication state initialization
- Role fetching after authentication
- Deactivated user handling
- Login and logout functionality
- Role-based authorization (hasRole, hasAnyRole)
- Role loading state management

---

## Running All User Story Tests

```bash
# Run all US3.1.4 tests
npm test -- --include='**/user-feedback/**'

# Run all US3.2.3 tests
npm test -- --include='**/authentication/**'

# Run all dedicated user story tests
npm test -- --include='**/user-feedback/**' --include='**/authentication/**'
```

## Test Structure

Both test suites follow the same structure:
1. **Setup:** Configure TestBed with necessary dependencies
2. **Acceptance Criteria Tests:** One describe block per AC
3. **Additional Tests:** Supporting functionality tests
4. **Cleanup:** Proper teardown and verification

## Notes

- Tests use Jasmine framework
- Angular Testing utilities (TestBed, ComponentFixture)
- RxJS testing patterns (of, throwError, Observable)
- Signal-based state management testing
- HTTP mocking with HttpClientTestingModule

# User Story E2E Tests

This directory contains dedicated end-to-end tests for specific user stories using Cypress.

## US3.1.4 - User Feedback and Error Handling

**Location:** `us314-user-feedback.cy.ts`

**Test Coverage:**
- AC1: Success messages after create/update operations
- AC2: Validation errors displayed near input fields
- AC3: Loading indicators during async operations
- AC4: API errors displayed in user-friendly format

**Run Tests:**
```bash
npx cypress run --spec "cypress/e2e/us314-user-feedback.cy.ts"
```

**Test Contexts:**
1. **Success Messages:** Verify success feedback after operations
2. **Validation Errors:** Test inline validation near fields
3. **Loading Indicators:** Verify spinners and disabled states
4. **API Error Handling:** Test error display for various API failures
5. **Clear Functionality:** Test form and message clearing
6. **Cross-Feature Consistency:** Verify pattern across features

---

## US3.2.3 - Secure Session Management

**Location:** `us323-authentication.cy.ts`

**Test Coverage:**
- AC1: Secure token storage (not exposed in storage/DOM)
- AC2: Token expiration handling (session maintenance)
- AC3: Authorization headers attached to API calls
- AC4: Backend token validation (401 on invalid tokens)

**Run Tests:**
```bash
npx cypress run --spec "cypress/e2e/us323-authentication.cy.ts"
```

**Test Contexts:**
1. **Secure Token Storage:** Verify tokens not exposed
2. **Token Expiration Handling:** Test session persistence
3. **Avoid Unauthorized API Calls:** Verify token attachment
4. **Backend Token Validation:** Test token validation
5. **Logout Functionality:** Test logout and session clearing
6. **Role-Based Authorization:** Test role-based access
7. **Session Persistence:** Test across navigation
8. **Error Handling:** Test auth error scenarios

---

## Running Tests

### Run All User Story E2E Tests
```bash
npx cypress run --spec "cypress/e2e/us3*.cy.ts"
```

### Run in Interactive Mode
```bash
# US3.1.4
npx cypress open --e2e --browser chrome

# Then select: us314-user-feedback.cy.ts

# US3.2.3
npx cypress open --e2e --browser chrome

# Then select: us323-authentication.cy.ts
```

### Run Specific Context
```bash
# Run only validation tests
npx cypress run --spec "cypress/e2e/us314-user-feedback.cy.ts" --grep "Validation Errors"

# Run only token storage tests
npx cypress run --spec "cypress/e2e/us323-authentication.cy.ts" --grep "Secure Token Storage"
```

## Test Prerequisites

### US3.1.4 Tests
- Backend API running on http://localhost:5005
- Test fixtures in `cypress/fixtures/vessel-types.json`
- Valid authentication credentials

### US3.2.3 Tests
- Keycloak running on https://vs-gate.dei.isep.ipp.pt:10479
- Test user credentials: admin.test / test123
- Backend API running and configured for JWT validation

## Test Data

### Vessel Types Fixture
Location: `cypress/fixtures/vessel-types.json`

Required structure:
```json
{
  "validVesselType": {
    "name": "Test Vessel Type",
    "description": "Test description",
    "capacity": 1000,
    "maxBays": 10,
    "maxRows": 5,
    "maxTier": 5
  }
}
```

## Custom Commands Used

Both test suites use custom Cypress commands:

- `cy.loginAndVisit(url)` - Login and navigate to URL
- `cy.realLogin(username, password)` - Perform real OIDC login

See `cypress/support/commands.ts` for implementation details.

## Test Patterns

### US3.1.4 Pattern
1. Navigate to form
2. Interact with form fields
3. Verify feedback (success/error/loading)
4. Assert UI state changes

### US3.2.3 Pattern
1. Authenticate user
2. Intercept API calls
3. Verify token handling
4. Assert security measures

## Debugging

### View Test Results
```bash
# Generate HTML report
npx cypress run --reporter mochawesome

# View in browser
open mochawesome-report/mochawesome.html
```

### Debug Failed Tests
```bash
# Run with video recording
npx cypress run --spec "cypress/e2e/us314-user-feedback.cy.ts" --video

# Screenshots saved to: cypress/screenshots/
# Videos saved to: cypress/videos/
```

## CI/CD Integration

These tests can be integrated into CI/CD pipelines:

```yaml
# Example GitHub Actions
- name: Run US3.1.4 E2E Tests
  run: npx cypress run --spec "cypress/e2e/us314-user-feedback.cy.ts"

- name: Run US3.2.3 E2E Tests
  run: npx cypress run --spec "cypress/e2e/us323-authentication.cy.ts"
```

---

## Feature E2E Tests

### Storage Areas

**Location:** `storage-areas.cy.ts`

**Test Coverage:**
- Create storage area with valid data
- Search and filter storage areas
- Update existing storage area
- Form validation

**Run Tests:**
```bash
npx cypress run --spec "cypress/e2e/storage-areas.cy.ts"
```

---

### Qualifications

**Location:** `qualifications.cy.ts`

**Test Coverage:**
- Create qualification with valid data
- Search and filter qualifications
- Update existing qualification
- Form validation (code and name max length)

**Run Tests:**
```bash
npx cypress run --spec "cypress/e2e/qualifications.cy.ts"
```

---

### Physical Resources

**Location:** `physical-resources.cy.ts`

**Test Coverage:**
- Create physical resource with valid data
- Manage qualifications (add/remove)
- Search and filter resources by multiple criteria
- Update existing resource
- Form validation

**Run Tests:**
```bash
npx cypress run --spec "cypress/e2e/physical-resources.cy.ts"
```

---

## Notes

- Tests use real authentication (not mocked)
- Tests interact with actual backend API
- Tests verify visual feedback elements
- Tests check both English and Portuguese text
- Tests validate accessibility and UX patterns

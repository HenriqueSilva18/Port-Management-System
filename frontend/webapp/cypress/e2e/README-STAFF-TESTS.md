# Staff Members - E2E Tests

This file contains end-to-end tests for the Staff Members feature using Cypress.

## Test File

**staff-members.cy.ts** - Complete E2E test suite for Staff Members functionality

## Test Coverage

### Create Staff Member Context
Tests the creation of new staff members through the UI.

**Test Cases:**
1. **Load create page** - Verifies the page loads correctly
2. **Create with valid data** - Tests successful staff member creation
3. **Validation errors** - Tests form validation for empty fields
4. **Mecanographic number max length** - Tests 50 character limit
5. **Name max length** - Tests 100 character limit
6. **Email format validation** - Tests email format requirements
7. **Add/remove qualifications** - Tests qualification management

**API Intercepts:**
- `POST /api/StaffMember` - Create staff member

### Search Staff Members Context
Tests the search and filtering functionality.

**Test Cases:**
1. **Load search page** - Verifies the page loads correctly
2. **Display table** - Tests results table rendering
3. **Filter by number** - Tests mecanographic number filter
4. **Filter by name** - Tests name filter
5. **Filter by status** - Tests status filter
6. **Clear filters** - Tests filter reset functionality

**API Intercepts:**
- `GET /api/StaffMember*` - List staff members with filters

### Update Staff Member Context
Tests the update functionality for existing staff members.

**Test Cases:**
1. **Load update page** - Verifies the page loads correctly
2. **Search, load, and update** - Tests complete update workflow
3. **Update email and phone** - Tests specific field updates
4. **Update status** - Tests status change
5. **Handle not found** - Tests error handling for non-existent staff

**API Intercepts:**
- `GET /api/StaffMember/{number}` - Get staff member by number
- `PUT /api/StaffMember/{number}` - Update staff member

## Running the Tests

### Run all E2E tests:
```bash
npm run cypress:open
```

### Run staff tests in headless mode:
```bash
npm run cypress:run -- --spec "cypress/e2e/staff-members.cy.ts"
```

### Run with specific browser:
```bash
npm run cypress:run -- --browser chrome --spec "cypress/e2e/staff-members.cy.ts"
```

## Test Data

Test data is stored in `cypress/fixtures/staff-members.json` and includes:
- 5 sample staff members
- Various statuses (ACTIVE, INACTIVE, ON_LEAVE)
- Different qualification combinations
- Valid email and phone formats

## Prerequisites

Before running tests:
1. Backend API must be running
2. Database must be seeded with test data
3. Authentication must be configured (tests use `cy.loginAndVisit()`)

## Best Practices

1. **Unique identifiers**: Tests use timestamps to generate unique data
2. **Wait strategies**: Tests use explicit waits for API calls
3. **Flexible selectors**: Tests use multiple selector strategies for robustness
4. **Error handling**: Tests verify both success and error scenarios
5. **Cleanup**: Tests are isolated and don't depend on each other

## Common Issues

### Test fails with "element not found"
- Increase wait times in `beforeEach` hooks
- Check if selectors match the actual HTML structure
- Verify the page loaded completely

### API intercepts not working
- Check API endpoint URLs match backend routes
- Verify backend is running and accessible
- Check CORS configuration

### Authentication issues
- Verify `cy.loginAndVisit()` command is properly configured
- Check authentication tokens are valid
- Ensure test user has proper permissions

## Maintenance

When updating the Staff Members feature:
1. Update test cases if UI changes
2. Update API intercepts if endpoints change
3. Update fixture data if data model changes
4. Update selectors if form field names change
5. Add new test cases for new functionality

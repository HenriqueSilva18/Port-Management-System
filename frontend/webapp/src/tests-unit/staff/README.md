# Staff Members - Unit Tests

This directory contains unit tests for the Staff Members feature using Jasmine/Karma.

## Test Files

### staff-create.spec.ts
Tests for the Staff Member creation component.

**Coverage:**
- Component initialization
- Form validation (mecanographic number, name, email, phone, status)
- Qualifications management (add, remove, duplicates)
- Form submission with success and error scenarios
- Form reset functionality

**Key Test Cases:**
- Validates required fields
- Validates max length constraints (50 chars for number, 100 for name)
- Validates email format
- Tests qualification array management
- Tests API error handling (Errors array, Message property, generic errors)
- Tests form reset and clear functionality

### staff-search.spec.ts
Tests for the Staff Member search component.

**Coverage:**
- Component initialization
- Search functionality with filters
- Results display
- Error handling
- Loading states
- Clear functionality

**Key Test Cases:**
- Tests search with no filters
- Tests individual filters (number, name, status)
- Tests multiple filters combined
- Tests empty results handling
- Tests various error response formats
- Tests loading state management

### staff-update.spec.ts
Tests for the Staff Member update component.

**Coverage:**
- Component initialization
- Form validation
- Fetch staff member data
- Update staff member
- Error handling
- Loading states
- Clear functionality

**Key Test Cases:**
- Tests fetching staff member by mecanographic number
- Tests form population with fetched data
- Tests field disabling after load
- Tests partial updates (only changed fields)
- Tests null value handling
- Tests various error scenarios
- Tests separate loading states for fetch and update

## Running the Tests

### Run all unit tests:
```bash
npm test
```

### Run only staff tests:
```bash
npm test -- --include='**/staff/**/*.spec.ts'
```

### Run with coverage:
```bash
npm run test:coverage
```

### Run in watch mode:
```bash
npm test -- --watch
```

## Test Structure

All tests follow the AAA pattern:
- **Arrange**: Set up test data and mocks
- **Act**: Execute the functionality being tested
- **Assert**: Verify the expected outcomes

## Mocking Strategy

- **StaffService**: Mocked to isolate component logic
- **TranslationService**: Mocked to return translation keys
- **Router**: Mocked to prevent navigation during tests
- **HTTP calls**: Not executed, service methods return observables

## Coverage Goals

- Line coverage: > 80%
- Branch coverage: > 75%
- Function coverage: > 80%
- Statement coverage: > 80%

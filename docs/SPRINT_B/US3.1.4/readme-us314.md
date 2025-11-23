# US3.1.4 - User Feedback and Error Handling (Frontend)

## Overview
This document presents the analysis and design views for User Story 3.1.4 in Sprint B, which covers the **frontend implementation** for providing clear feedback to users when actions succeed or fail in the SPA. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its user experience patterns for feedback and error handling.

---

## User Story

**As a System User**, I want to receive clear feedback when actions succeed or fail in the SPA, so that I understand what happened and can react accordingly.

### Acceptance Criteria

- Success messages must be shown after completing actions like save, update, or deactivate.
- Validation errors must be shown near the affected input fields.
- Loading indicators must be used during asynchronous operations.
- Errors (e.g. due API calls) must be captured and displayed in a user-friendly format.

---

## Implementation Overview

### Key Components

#### 1. Success Messages
- Displayed after successful operations (create, update, delete)
- Positioned in the card actions area
- Styled with green color for positive feedback
- Auto-cleared on new form interactions

#### 2. Validation Errors
- Inline validation using Angular Material `<mat-error>`
- Displayed directly below affected input fields
- Real-time validation feedback
- Validators: `required`, `pattern`, `maxLength`, `min`, `minLength`

#### 3. Loading Indicators
- Material spinner (`<mat-spinner>`) during async operations
- Button states disabled during loading
- Multiple loading states: `loading()`, `loadingFetch()`, `loadingUpdate()`
- RxJS `finalize()` operator ensures loading state cleanup

#### 4. API Error Handling
- Centralized error processing in components
- Method `getApiErrorMessage()` for consistent error formatting
- Priority: `err.error.Errors` → `err.error.Message` → `err.error` → translated default
- User-friendly error messages displayed in card actions area

---

## Implementation Pattern

### TypeScript Component Pattern

```typescript
// Signals for reactive state management
loading = signal(false);
errorMessage = signal<string | null>(null);
successMessage = signal<string | null>(null);

// Form submission with complete feedback
onSubmit(): void {
  this.errorMessage.set(null);
  this.successMessage.set(null);
  
  if (this.form.invalid) {
    this.errorMessage.set(this.t.translate('form_invalid'));
    return;
  }
  
  this.loading.set(true);
  
  this.service.operation(data).pipe(
    finalize(() => this.loading.set(false))
  ).subscribe({
    next: () => {
      this.successMessage.set(this.t.translate('success_message'));
      this.form.reset();
    },
    error: (err) => {
      this.errorMessage.set(this.getApiErrorMessage(err, 'error_key'));
      this.successMessage.set(null);
    }
  });
}

// Centralized error message processing
private getApiErrorMessage(err: any, defaultKey: string): string {
  if (err.error?.Errors && Array.isArray(err.error.Errors)) {
    return err.error.Errors.join(', ');
  }
  if (err.error?.Message) {
    return err.error.Message;
  }
  if (err.error && typeof err.error === 'string') {
    return err.error;
  }
  return this.t.translate(defaultKey);
}
```

### HTML Template Pattern

```html
<mat-card-content>
  <!-- Form fields with inline validation -->
  <mat-form-field appearance="outline">
    <mat-label>{{ t.translate('field_name') }}</mat-label>
    <input matInput formControlName="name" required>
    <mat-error *ngIf="form.get('name')?.hasError('required')">
      {{ t.translate('field_required') }}
    </mat-error>
    <mat-error *ngIf="form.get('name')?.hasError('maxlength')">
      {{ t.translate('field_max_100') }}
    </mat-error>
  </mat-form-field>
</mat-card-content>

<mat-card-actions class="card-actions">
  <!-- Success/Error messages -->
  @if (successMessage()) {
    <span class="success-message">{{ successMessage() }}</span>
  }
  @if (errorMessage()) {
    <span class="error-message">{{ errorMessage() }}</span>
  }
  
  <span class="spacer"></span>
  
  <!-- Submit button with loading state -->
  <button mat-flat-button color="primary" type="submit" 
          [disabled]="loading() || form.invalid">
    @if (!loading()) {
      <mat-icon>save</mat-icon>
      <span>{{ t.translate('save') }}</span>
    } @else {
      <mat-spinner diameter="20"></mat-spinner>
    }
  </button>
</mat-card-actions>
```

### SCSS Styling Pattern

```scss
.card-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  
  .error-message {
    color: var(--mat-warn-color, #f44336);
    font-size: 14px;
  }
  
  .success-message {
    color: var(--mat-primary-color, #00695c);
    font-size: 14px;
    font-weight: 500;
  }
  
  .spacer {
    flex: 1 1 auto;
  }
}
```

---

## Implemented Components

### Components with Full Feedback Implementation

1. **Vessels**
   - `vessels-create.ts` - Create vessel with validation and feedback
   - `vessels-update.ts` - Update vessel with fetch and update states
   - `vessels-search.ts` - Search with loading indicators

2. **Vessel Types**
   - `vessel-types-create.ts` - Create with validation
   - `vessel-types-update.ts` - Update with two-step process (fetch + update)
   - `vessel-types-search.ts` - Search with filters

3. **Storage Areas**
   - `storage-areas-create.ts` - Create with validation
   - `storage-areas-update.ts` - Update with error handling
   - `storage-areas-search.ts` - Search functionality

4. **Docks**
   - `docks-create.ts` - Create with complex validation
   - `docks-update.ts` - Update with domain model validation
   - `docks-search.ts` - Search with filters

5. **Organizations**
   - `organizations-create.ts` - Create with representatives
   - `organizations-update.ts` - Update organization data
   - `organizations-search.ts` - Search functionality

6. **Staff Members**
   - `staff-create.ts` - Create with qualifications
   - `staff-update.ts` - Update staff data
   - `staff-search.ts` - Search functionality

7. **Physical Resources**
   - `resources-create.ts` - Create resources
   - `resources-update.ts` - Update resources
   - `resources-search.ts` - Search functionality

8. **Qualifications**
   - `qualifications-create.ts` - Create qualifications
   - `qualifications-update.ts` - Update qualifications
   - `qualifications-search.ts` - Search functionality

---

## Validation Types Implemented

### Field-Level Validators

| Validator | Usage | Example |
|-----------|-------|---------|
| `required` | Mandatory fields | All entity names, IDs |
| `pattern` | Format validation | IMO numbers: `/^IMO\d{7}$/` |
| `maxLength` | Character limits | Names (100), Descriptions (250) |
| `min` | Minimum numeric values | Capacity (1), Dimensions (0.1) |
| `minLength` | Minimum array length | Allowed vessel types (1) |
| `email` | Email format | Representative emails |

### Custom Validation

- Domain-specific validation in use cases
- Cross-field validation
- Business rule validation
- Async validation for uniqueness checks

---

## Error Handling Strategy

### Error Types

1. **Validation Errors** (400)
   - Form validation errors
   - Business rule violations
   - Displayed inline or in error message area

2. **Not Found Errors** (404)
   - Entity not found during fetch
   - Specific error messages
   - Clear user guidance

3. **Conflict Errors** (409)
   - Duplicate entries
   - Concurrency issues
   - Informative messages

4. **Server Errors** (500)
   - Generic error handling
   - Fallback to translated messages
   - Logged for debugging

### Error Message Priority

```
1. err.error.Errors[] (array of validation errors)
2. err.error.Message (single error message)
3. err.error (string error)
4. Translated default message
```

---

## Testing

### Unit Tests

**Test Coverage:**
- Form validation states
- Success message display
- Error message handling
- Loading state management
- API error processing

**Example Test Cases:**
```typescript
it('should show success message on successful submission', (done) => {
  mockUseCase.execute.and.returnValue(of({} as any));
  component.onSubmit();
  
  setTimeout(() => {
    expect(component.successMessage()).toBeTruthy();
    expect(component.errorMessage()).toBeNull();
    expect(component.loading()).toBeFalse();
    done();
  }, 100);
});

it('should handle ValidationError and set error message', (done) => {
  const error = new ValidationError('Name already exists');
  mockUseCase.execute.and.returnValue(throwError(() => error));
  
  component.onSubmit();
  
  setTimeout(() => {
    expect(component.errorMessage()).toContain('validation_error');
    done();
  }, 100);
});
```

### E2E Tests (Cypress)

**Test Coverage:**
- Validation error visibility
- Success message display
- Loading indicators
- Server-side error handling

**Example Test Cases:**
```typescript
it('should show validation errors for empty form', () => {
  cy.get('button[type="submit"]').should('be.disabled');
  cy.get('input[formControlName="name"]').focus().blur();
  cy.get('mat-error').should('be.visible');
});

it('should handle server-side validation errors', () => {
  cy.intercept('POST', '**/api/**', {
    statusCode: 400,
    body: { error: ['Validation failed'] }
  }).as('createError');
  
  // Fill form and submit
  cy.get('button[type="submit"]').click();
  cy.wait('@createError');
  
  cy.get('.error-message').should('contain', 'Validation failed');
});
```

---

## Technologies Used

- **Angular 18** - Framework
- **Angular Material** - UI components and validation
- **RxJS** - Reactive programming and error handling
- **Angular Signals** - Reactive state management
- **TypeScript** - Type safety
- **SCSS** - Styling

---

## Best Practices Implemented

1. **Consistent Pattern** - Same feedback pattern across all CRUD operations
2. **User-Friendly Messages** - Translated, clear error messages
3. **Immediate Feedback** - Real-time validation
4. **Loading States** - Clear indication of async operations
5. **Error Recovery** - Clear actions for users to take
6. **Accessibility** - Proper ARIA labels and error associations
7. **Responsive Design** - Feedback works on all screen sizes

---

## Future Enhancements

- Global toast/snackbar notifications for system-wide messages
- Undo functionality for destructive actions
- Optimistic UI updates
- Offline error handling
- Error reporting to monitoring service

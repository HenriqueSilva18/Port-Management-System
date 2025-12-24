# Shared Utilities

This directory contains shared utility functions used across the OEM Backend application.

## Date Parser Utility

The `dateParser` module provides utilities for parsing and formatting dates in DD-MM-YYYY format, which is the standard format used in the Operation Plan search API.

### Usage

```typescript
import { parseDateDDMMYYYY, isValidDateFormat, formatDateDDMMYYYY } from './shared/utils';

// Parse a date string
try {
  const date = parseDateDDMMYYYY('15-01-2024', 'startDate');
  console.log(date); // Date object: 2024-01-15T00:00:00.000Z
} catch (error) {
  if (error instanceof ValidationError) {
    console.error(`Invalid date: ${error.message}`);
  }
}

// Validate date format without parsing
if (isValidDateFormat('15-01-2024')) {
  console.log('Valid format');
}

// Format a Date object back to DD-MM-YYYY
const date = new Date('2024-01-15');
const formatted = formatDateDDMMYYYY(date);
console.log(formatted); // '15-01-2024'
```

### Functions

#### `parseDateDDMMYYYY(dateString: string, fieldName?: string): Date`

Parses a date string in DD-MM-YYYY format to a Date object.

- **Parameters:**
  - `dateString`: Date string in DD-MM-YYYY format
  - `fieldName`: Optional field name for error messages (defaults to 'date')
- **Returns:** Date object set to start of day in UTC
- **Throws:** `ValidationError` if the format is invalid or the date doesn't exist

#### `isValidDateFormat(dateString: string): boolean`

Validates if a string matches the DD-MM-YYYY format pattern.

- **Parameters:**
  - `dateString`: String to validate
- **Returns:** `true` if format is valid, `false` otherwise
- **Note:** This only checks format, not if the date actually exists

#### `formatDateDDMMYYYY(date: Date): string`

Formats a Date object to DD-MM-YYYY string.

- **Parameters:**
  - `date`: Date object to format
- **Returns:** Date string in DD-MM-YYYY format

### Error Handling

The parser throws `ValidationError` for:
- Invalid format (e.g., YYYY-MM-DD, single-digit components)
- Invalid month (not 01-12)
- Invalid day (not 01-31)
- Non-existent dates (e.g., 31-02-2024, 29-02-2023)

All errors include the field name and a descriptive message.

### Requirements

This utility satisfies requirements 1.4 and 1.5 from the Operation Plan Search specification:
- Requirement 1.4: Validates date format and returns appropriate errors
- Requirement 1.5: Supports DD-MM-YYYY date format

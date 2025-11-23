# Scheduling Feature

## Overview
The Scheduling feature allows authorized users (ADMIN, LOGISTICS_OPERATOR, and TESTER) to compute vessel schedules for a specific date using two different algorithms.

## Access Control
- **Roles:** ADMIN, LOGISTICS_OPERATOR, TESTER
- **Route:** `/scheduling`
- **Sidebar:** Operations > Scheduling

## Features

### 1. Date Selection
- Material date picker for selecting the target date
- Required field validation
- Date format: YYYY-MM-DD

### 2. Compute Schedule
- Calls: `POST https://vs-gate.dei.isep.ipp.pt:10841/api/iarti/schedule`
- Payload: `{ "date": "2025-11-15" }`
- Computes a standard schedule for the selected date

### 3. Compute Optimal Schedule
- Calls: `POST https://vs-gate.dei.isep.ipp.pt:10841/api/iarti/schedule-optimal`
- Payload: `{ "date": "2025-11-15" }`
- Computes an optimized schedule for the selected date

### 4. Results Display
- Shows the API response in JSON format
- Scrollable container for large responses
- Clear formatting for readability

### 5. Error Handling
- Displays user-friendly error messages
- Handles network errors
- Handles API errors

## User Interface

### Components
- **Date Picker:** Material date picker for date selection
- **Compute Schedule Button:** Primary button to compute standard schedule
- **Compute Optimal Schedule Button:** Accent button to compute optimal schedule
- **Clear Button:** Resets the form and clears results
- **Loading Indicator:** Shows spinner during API calls
- **Results Panel:** Displays API response in formatted JSON
- **Error Panel:** Shows error messages when API calls fail

### Styling
- Responsive design
- Maximum width: 800px
- Centered layout
- Material Design components
- Color-coded error messages

## Technical Details

### Dependencies
- Angular 18
- Angular Material (Card, Button, Form Field, Input, Datepicker, Progress Spinner)
- Reactive Forms
- HttpClient

### Form Validation
- Date field is required
- Buttons disabled when form is invalid
- Buttons disabled during API calls

### API Integration
- Direct HTTP calls to external API
- No authentication required for the scheduling endpoints
- JSON payload format
- Error handling with user feedback

## Testing

### Unit Tests
Location: `scheduling.spec.ts`

Tests:
- Component creation
- Form initialization
- Date field validation
- Date formatting
- Clear functionality

### E2E Tests
Location: `cypress/e2e/scheduling.cy.ts`

Tests:
- Page display
- Date picker interaction
- Button states
- API calls
- Results display
- Error handling
- Clear functionality

## Translations

### English (en.json)
- `scheduling`: "Scheduling"
- `date`: "Date"
- `compute_schedule`: "Compute Schedule"
- `compute_optimal_schedule`: "Compute Optimal Schedule"
- `results`: "Results"
- `clear`: "Clear"
- `field_required`: "Field is required."

### Portuguese (pt.json)
- `scheduling`: "Agendamento"
- `date`: "Data"
- `compute_schedule`: "Calcular Agendamento"
- `compute_optimal_schedule`: "Calcular Agendamento Ótimo"
- `results`: "Resultados"
- `clear`: "Limpar"
- `field_required`: "Campo obrigatório."

## Future Enhancements
- Add filters for specific vessels or docks
- Export results to CSV/PDF
- Compare multiple schedules
- Save favorite schedules
- Schedule history
- Real-time updates

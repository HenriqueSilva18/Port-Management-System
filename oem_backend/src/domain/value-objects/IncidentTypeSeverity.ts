/**
 * Severity levels for Incident Types
 * Enum representing the severity classification of an incident type
 * As per US 4.1.12: Minor, Major, Critical
 */
export enum IncidentTypeSeverity {
  MINOR = 'MINOR',
  MAJOR = 'MAJOR',
  CRITICAL = 'CRITICAL'
}

/**
 * Helper function to validate incident type severity values
 */
export function isValidIncidentTypeSeverity(value: string): value is IncidentTypeSeverity {
  return Object.values(IncidentTypeSeverity).includes(value as IncidentTypeSeverity);
}

/**
 * Helper function to parse incident type severity from string
 */
export function parseIncidentTypeSeverity(value: string): IncidentTypeSeverity {
  const upperValue = value.toUpperCase();
  if (isValidIncidentTypeSeverity(upperValue)) {
    return upperValue as IncidentTypeSeverity;
  }
  throw new Error(`Invalid incident type severity value: ${value}. Must be one of: ${Object.values(IncidentTypeSeverity).join(', ')}`);
}

/**
 * Severity levels for incidents
 * Enum representing the severity of an incident
 */
export enum Severity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

/**
 * Helper function to validate severity values
 */
export function isValidSeverity(value: string): value is Severity {
  return Object.values(Severity).includes(value as Severity);
}

/**
 * Helper function to parse severity from string
 */
export function parseSeverity(value: string): Severity {
  const upperValue = value.toUpperCase();
  if (isValidSeverity(upperValue)) {
    return upperValue as Severity;
  }
  throw new Error(`Invalid severity value: ${value}. Must be one of: ${Object.values(Severity).join(', ')}`);
}

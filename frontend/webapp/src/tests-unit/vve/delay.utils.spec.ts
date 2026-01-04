/**
 * Unit Tests for Delay Utilities
 * Feature: vve-delay-display
 * 
 * Tests the delay calculation, formatting, and styling functions
 * using property-based testing patterns with multiple test cases
 */

import {
    calculateDelay,
    calculateTotalDelay,
    formatDelay,
    getDelayClass,
    calculateDelayDisplayInfo,
    formatDateTime
} from '@app/core/utils/delay.utils';

describe('Delay Utils - Property Tests', () => {

    /**
     * Property 1: Delay Calculation Correctness
     * For any pair of actual and expected times where both are valid dates,
     * the calculated delay SHALL equal the difference (actual - expected) converted to minutes
     * 
     * **Feature: vve-delay-display, Property 1: Delay Calculation Correctness**
     * **Validates: Requirements 2.1, 2.2**
     */
    describe('Property 1: Delay Calculation Correctness', () => {
        
        // Test with multiple date pairs to simulate property-based testing
        const testCases = [
            { actual: '2025-01-15T10:30:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: 30 },
            { actual: '2025-01-15T09:45:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: -15 },
            { actual: '2025-01-15T10:00:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: 0 },
            { actual: '2025-01-15T12:00:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: 120 },
            { actual: '2025-01-15T08:00:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: -120 },
            { actual: '2025-01-16T10:00:00Z', expected: '2025-01-15T10:00:00Z', expectedDelay: 1440 }, // 24 hours
        ];

        testCases.forEach(({ actual, expected, expectedDelay }) => {
            it(`should calculate delay of ${expectedDelay} min for actual=${actual} and expected=${expected}`, () => {
                const result = calculateDelay(actual, expected);
                expect(result).toBe(expectedDelay);
            });
        });

        it('should work with Date objects', () => {
            const actual = new Date('2025-01-15T10:30:00Z');
            const expected = new Date('2025-01-15T10:00:00Z');
            expect(calculateDelay(actual, expected)).toBe(30);
        });

        it('should return null for null actual', () => {
            expect(calculateDelay(null, '2025-01-15T10:00:00Z')).toBeNull();
        });

        it('should return null for null expected', () => {
            expect(calculateDelay('2025-01-15T10:00:00Z', null)).toBeNull();
        });

        it('should return null for undefined values', () => {
            expect(calculateDelay(undefined, '2025-01-15T10:00:00Z')).toBeNull();
            expect(calculateDelay('2025-01-15T10:00:00Z', undefined)).toBeNull();
        });

        it('should return null for invalid date strings', () => {
            expect(calculateDelay('invalid', '2025-01-15T10:00:00Z')).toBeNull();
            expect(calculateDelay('2025-01-15T10:00:00Z', 'invalid')).toBeNull();
        });

        // Property: delay = actual - expected (in minutes)
        it('should satisfy the property: delay = (actual - expected) / 60000', () => {
            for (let i = 0; i < 100; i++) {
                const baseTime = new Date('2025-01-15T10:00:00Z').getTime();
                const offsetMinutes = Math.floor(Math.random() * 1000) - 500; // -500 to +500 minutes
                const actual = new Date(baseTime + offsetMinutes * 60 * 1000);
                const expected = new Date(baseTime);
                
                const result = calculateDelay(actual, expected);
                expect(result).toBe(offsetMinutes);
            }
        });
    });

    /**
     * Property 2: Total Delay Summation
     * For any arrival delay and departure delay values:
     * - If both are numbers, total delay SHALL equal their sum
     * - If only arrival delay is a number, total delay SHALL equal arrival delay
     * - If both are null, total delay SHALL be null
     * 
     * **Feature: vve-delay-display, Property 2: Total Delay Summation**
     * **Validates: Requirements 3.1, 3.2**
     */
    describe('Property 2: Total Delay Summation', () => {
        
        it('should return sum when both delays are numbers', () => {
            expect(calculateTotalDelay(30, 15)).toBe(45);
            expect(calculateTotalDelay(-10, 20)).toBe(10);
            expect(calculateTotalDelay(-10, -20)).toBe(-30);
            expect(calculateTotalDelay(0, 0)).toBe(0);
        });

        it('should return arrival delay when departure is null', () => {
            expect(calculateTotalDelay(30, null)).toBe(30);
            expect(calculateTotalDelay(-15, null)).toBe(-15);
            expect(calculateTotalDelay(0, null)).toBe(0);
        });

        it('should return departure delay when arrival is null', () => {
            expect(calculateTotalDelay(null, 30)).toBe(30);
            expect(calculateTotalDelay(null, -15)).toBe(-15);
        });

        it('should return null when both are null', () => {
            expect(calculateTotalDelay(null, null)).toBeNull();
        });

        // Property: total = arrival + departure (when both exist)
        it('should satisfy the property: total = arrival + departure', () => {
            for (let i = 0; i < 100; i++) {
                const arrival = Math.floor(Math.random() * 200) - 100;
                const departure = Math.floor(Math.random() * 200) - 100;
                
                const result = calculateTotalDelay(arrival, departure);
                expect(result).toBe(arrival + departure);
            }
        });
    });

    /**
     * Property 3: Delay Formatting Consistency
     * For any delay value in minutes:
     * - Positive values SHALL be formatted with "+" prefix
     * - Negative values SHALL be formatted with "-" prefix
     * - Zero SHALL be formatted as "0 min"
     * - Null values SHALL be formatted as "N/A"
     * 
     * **Feature: vve-delay-display, Property 3: Delay Formatting Consistency**
     * **Validates: Requirements 2.3, 4.2**
     */
    describe('Property 3: Delay Formatting Consistency', () => {
        
        it('should format positive delays with + prefix', () => {
            expect(formatDelay(30)).toBe('+30 min');
            expect(formatDelay(1)).toBe('+1 min');
            expect(formatDelay(120)).toBe('+120 min');
        });

        it('should format negative delays with - prefix', () => {
            expect(formatDelay(-15)).toBe('-15 min');
            expect(formatDelay(-1)).toBe('-1 min');
            expect(formatDelay(-120)).toBe('-120 min');
        });

        it('should format zero as "0 min"', () => {
            expect(formatDelay(0)).toBe('0 min');
        });

        it('should format null as "N/A"', () => {
            expect(formatDelay(null)).toBe('N/A');
        });

        // Property: positive values have + prefix
        it('should satisfy the property: positive values have + prefix', () => {
            for (let i = 1; i <= 100; i++) {
                const result = formatDelay(i);
                expect(result.startsWith('+')).toBeTrue();
                expect(result).toContain('min');
            }
        });

        // Property: negative values have - prefix
        it('should satisfy the property: negative values have - prefix', () => {
            for (let i = -100; i < 0; i++) {
                const result = formatDelay(i);
                expect(result.startsWith('-')).toBeTrue();
                expect(result).toContain('min');
            }
        });
    });

    /**
     * Property 4: Delay Styling Classification
     * For any delay value in minutes with a tolerance of 5 minutes:
     * - Values > tolerance SHALL return 'delay-late' class
     * - Values < -tolerance SHALL return 'delay-early' class
     * - Values within [-tolerance, tolerance] SHALL return 'delay-neutral' class
     * - Null values SHALL return 'delay-neutral' class
     * 
     * **Feature: vve-delay-display, Property 4: Delay Styling Classification**
     * **Validates: Requirements 2.4, 2.5, 4.3, 4.4, 4.5**
     */
    describe('Property 4: Delay Styling Classification', () => {
        
        const DEFAULT_TOLERANCE = 5;

        it('should return delay-late for values > tolerance', () => {
            expect(getDelayClass(6)).toBe('delay-late');
            expect(getDelayClass(10)).toBe('delay-late');
            expect(getDelayClass(100)).toBe('delay-late');
        });

        it('should return delay-early for values < -tolerance', () => {
            expect(getDelayClass(-6)).toBe('delay-early');
            expect(getDelayClass(-10)).toBe('delay-early');
            expect(getDelayClass(-100)).toBe('delay-early');
        });

        it('should return delay-neutral for values within tolerance', () => {
            expect(getDelayClass(0)).toBe('delay-neutral');
            expect(getDelayClass(5)).toBe('delay-neutral');
            expect(getDelayClass(-5)).toBe('delay-neutral');
            expect(getDelayClass(3)).toBe('delay-neutral');
            expect(getDelayClass(-3)).toBe('delay-neutral');
        });

        it('should return delay-neutral for null', () => {
            expect(getDelayClass(null)).toBe('delay-neutral');
        });

        it('should respect custom tolerance', () => {
            expect(getDelayClass(8, 10)).toBe('delay-neutral');
            expect(getDelayClass(11, 10)).toBe('delay-late');
            expect(getDelayClass(-11, 10)).toBe('delay-early');
        });

        // Property: values > tolerance are always 'delay-late'
        it('should satisfy the property: values > tolerance are delay-late', () => {
            for (let i = DEFAULT_TOLERANCE + 1; i <= 100; i++) {
                expect(getDelayClass(i)).toBe('delay-late');
            }
        });

        // Property: values < -tolerance are always 'delay-early'
        it('should satisfy the property: values < -tolerance are delay-early', () => {
            for (let i = -100; i < -DEFAULT_TOLERANCE; i++) {
                expect(getDelayClass(i)).toBe('delay-early');
            }
        });

        // Property: values within [-tolerance, tolerance] are always 'delay-neutral'
        it('should satisfy the property: values within tolerance are delay-neutral', () => {
            for (let i = -DEFAULT_TOLERANCE; i <= DEFAULT_TOLERANCE; i++) {
                expect(getDelayClass(i)).toBe('delay-neutral');
            }
        });
    });

    /**
     * Integration test for calculateDelayDisplayInfo
     */
    describe('calculateDelayDisplayInfo Integration', () => {
        
        it('should calculate all delay info correctly', () => {
            const result = calculateDelayDisplayInfo(
                '2025-01-15T10:30:00Z', // actual arrival (30 min late)
                '2025-01-15T10:00:00Z', // expected arrival
                '2025-01-15T14:15:00Z', // actual departure (15 min late)
                '2025-01-15T14:00:00Z'  // expected departure
            );

            expect(result.arrivalDelay).toBe(30);
            expect(result.departureDelay).toBe(15);
            expect(result.totalDelay).toBe(45);
            expect(result.arrivalDelayFormatted).toBe('+30 min');
            expect(result.departureDelayFormatted).toBe('+15 min');
            expect(result.totalDelayFormatted).toBe('+45 min');
            expect(result.arrivalDelayClass).toBe('delay-late');
            expect(result.departureDelayClass).toBe('delay-late');
            expect(result.totalDelayClass).toBe('delay-late');
        });

        it('should handle early arrivals', () => {
            const result = calculateDelayDisplayInfo(
                '2025-01-15T09:45:00Z', // actual arrival (15 min early)
                '2025-01-15T10:00:00Z', // expected arrival
                null,                    // no departure yet
                '2025-01-15T14:00:00Z'  // expected departure
            );

            expect(result.arrivalDelay).toBe(-15);
            expect(result.departureDelay).toBeNull();
            expect(result.totalDelay).toBe(-15);
            expect(result.arrivalDelayFormatted).toBe('-15 min');
            expect(result.departureDelayFormatted).toBe('N/A');
            expect(result.arrivalDelayClass).toBe('delay-early');
        });

        it('should handle missing expected times', () => {
            const result = calculateDelayDisplayInfo(
                '2025-01-15T10:30:00Z',
                null,
                '2025-01-15T14:00:00Z',
                null
            );

            expect(result.arrivalDelay).toBeNull();
            expect(result.departureDelay).toBeNull();
            expect(result.totalDelay).toBeNull();
            expect(result.arrivalDelayFormatted).toBe('N/A');
            expect(result.departureDelayFormatted).toBe('N/A');
            expect(result.totalDelayFormatted).toBe('N/A');
        });
    });

    /**
     * formatDateTime tests
     */
    describe('formatDateTime', () => {
        
        it('should format valid dates', () => {
            const result = formatDateTime('2025-01-15T10:30:00Z');
            expect(result).toContain('15');
            expect(result).toContain('01');
            expect(result).toContain('2025');
        });

        it('should return N/A for null', () => {
            expect(formatDateTime(null)).toBe('N/A');
        });

        it('should return N/A for undefined', () => {
            expect(formatDateTime(undefined)).toBe('N/A');
        });

        it('should return N/A for invalid date string', () => {
            expect(formatDateTime('invalid')).toBe('N/A');
        });
    });
});

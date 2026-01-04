/**
 * Delay Utilities for VVE (Vessel Visit Execution)
 * Provides functions for calculating, formatting, and styling delay information
 * 
 * Requirements: 2.1, 2.2, 2.3, 3.1
 */

export interface DelayInfo {
    arrivalDelay: number | null;      // em minutos
    departureDelay: number | null;    // em minutos
    totalDelay: number | null;        // em minutos
}

export interface DelayDisplayInfo extends DelayInfo {
    arrivalDelayFormatted: string;
    departureDelayFormatted: string;
    totalDelayFormatted: string;
    arrivalDelayClass: string;
    departureDelayClass: string;
    totalDelayClass: string;
}

/**
 * Calcula o atraso entre dois tempos
 * @param actual - Tempo real (Date ou ISO string)
 * @param expected - Tempo previsto (Date ou ISO string)
 * @returns Atraso em minutos (positivo = atrasado, negativo = adiantado), null se inputs inválidos
 */
export function calculateDelay(actual: Date | string | null | undefined, expected: Date | string | null | undefined): number | null {
    if (!actual || !expected) {
        return null;
    }

    const actualDate = actual instanceof Date ? actual : new Date(actual);
    const expectedDate = expected instanceof Date ? expected : new Date(expected);

    // Verificar se as datas são válidas
    if (isNaN(actualDate.getTime()) || isNaN(expectedDate.getTime())) {
        return null;
    }

    // Calcular diferença em minutos (actual - expected)
    const diffMs = actualDate.getTime() - expectedDate.getTime();
    const diffMinutes = Math.round(diffMs / (1000 * 60));

    return diffMinutes;
}

/**
 * Calcula o atraso total (chegada + partida)
 * @param arrivalDelay - Atraso na chegada em minutos
 * @param departureDelay - Atraso na partida em minutos
 * @returns Soma dos atrasos, ou apenas arrivalDelay se departureDelay é null
 */
export function calculateTotalDelay(arrivalDelay: number | null, departureDelay: number | null): number | null {
    // Se arrivalDelay é null, não podemos calcular total delay corretamente sem arrival
    if (arrivalDelay === null) {
        return null;
    }

    // Se departureDelay é null, o total é apenas o arrivalDelay
    if (departureDelay === null) {
        return arrivalDelay;
    }

    // Se ambos existem, soma-se
    return arrivalDelay + departureDelay;
}

/**
 * Formata o atraso para exibição
 * @param delayMinutes - Atraso em minutos
 * @returns String formatada (e.g., "+30 min", "-15 min", "0 min", "N/A")
 */
export function formatDelay(delayMinutes: number | null): string {
    if (delayMinutes === null) {
        return 'N/A';
    }

    if (delayMinutes === 0) {
        return '0 min';
    }

    const sign = delayMinutes > 0 ? '+' : '';
    return `${sign}${delayMinutes} min`;
}

/**
 * Retorna a classe CSS baseada no valor do atraso
 * @param delayMinutes - Atraso em minutos
 * @param tolerance - Tolerância em minutos (default: 5)
 * @returns 'delay-late' | 'delay-early' | 'delay-neutral'
 */
export function getDelayClass(delayMinutes: number | null, tolerance: number = 5): string {
    if (delayMinutes === null) {
        return 'delay-neutral';
    }

    if (delayMinutes > tolerance) {
        return 'delay-late';
    }

    if (delayMinutes < -tolerance) {
        return 'delay-early';
    }

    return 'delay-neutral';
}

/**
 * Calcula todas as informações de atraso para exibição
 * @param actualArrival - Chegada real
 * @param expectedArrival - Chegada prevista
 * @param actualDeparture - Partida real
 * @param expectedDeparture - Partida prevista
 * @returns Objeto com todos os valores de atraso e formatação
 */
export function calculateDelayDisplayInfo(
    actualArrival: Date | string | null | undefined,
    expectedArrival: Date | string | null | undefined,
    actualDeparture: Date | string | null | undefined,
    expectedDeparture: Date | string | null | undefined
): DelayDisplayInfo {
    const arrivalDelay = calculateDelay(actualArrival, expectedArrival);
    const departureDelay = calculateDelay(actualDeparture, expectedDeparture);
    const totalDelay = calculateTotalDelay(arrivalDelay, departureDelay);

    return {
        arrivalDelay,
        departureDelay,
        totalDelay,
        arrivalDelayFormatted: formatDelay(arrivalDelay),
        departureDelayFormatted: formatDelay(departureDelay),
        totalDelayFormatted: formatDelay(totalDelay),
        arrivalDelayClass: getDelayClass(arrivalDelay),
        departureDelayClass: getDelayClass(departureDelay),
        totalDelayClass: getDelayClass(totalDelay)
    };
}

/**
 * Formata uma data para exibição consistente
 * @param date - Data a formatar
 * @returns String formatada ou "N/A"
 */
export function formatDateTime(date: Date | string | null | undefined): string {
    if (!date) {
        return 'N/A';
    }

    const dateObj = date instanceof Date ? date : new Date(date);

    if (isNaN(dateObj.getTime())) {
        return 'N/A';
    }

    return dateObj.toLocaleString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

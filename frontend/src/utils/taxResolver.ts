import dayjs, { type Dayjs } from 'dayjs';

import type { Tax } from '../types/taxTypes';
import type { TaxRate } from '../types/taxRateTypes';
import type { TaxAssignment } from '../types/taxAssignmentTypes';

export interface TaxCatalog {
    taxes: Tax[];
    rates: Record<number, TaxRate[]>;
    assignments: Record<number, TaxAssignment[]>;
}

export interface ResolvedTax {
    tax: Tax;
    rate: number;
}

const SPECIFICITY = { GLOBAL: 1, CATEGORY: 2, PRODUCT: 3 } as const;

const covers = (
    from: string,
    until: string | null,
    date: Dayjs,
) =>
    !dayjs(from).isAfter(date, 'day') &&
    (!until || !dayjs(until).isBefore(date, 'day'));

export const currentRate = (rates: TaxRate[] = [], date: Dayjs = dayjs()) =>
    rates.find((r) => covers(r.validFrom, r.validUntil, date));

/**
 * IMPORTANTE: esto tiene que reflejar el resolver del backend.
 * Regla usada: por cada impuesto, entre las reglas que matchean gana la de
 * mayor prioridad; si empatan, la más específica (PRODUCT > CATEGORY > GLOBAL);
 * si siguen empatadas, EXCLUDE gana. Si la ganadora es APPLY, el impuesto aplica.
 * Si el backend usa otro criterio, ajustá solo esta función.
 */
export function resolveTaxes(
    catalog: TaxCatalog,
    target: { productId?: number; categoryId?: number | null },
    operation: 'SALE' | 'PURCHASE' = 'SALE',
    date: Dayjs = dayjs(),
): ResolvedTax[] {
    const result: ResolvedTax[] = [];

    for (const tax of catalog.taxes) {
        if (!tax.active) continue;

        const rate = currentRate(catalog.rates[tax.id], date);
        if (!rate) continue;

        const rules = (catalog.assignments[tax.id] ?? []).filter(
            (a) =>
                a.active &&
                (a.operation === 'BOTH' || a.operation === operation) &&
                covers(a.validFrom, a.validUntil, date) &&
                (a.scope === 'GLOBAL' ||
                    (a.scope === 'CATEGORY' &&
                        a.categoryId != null &&
                        a.categoryId === target.categoryId) ||
                    (a.scope === 'PRODUCT' &&
                        a.productId != null &&
                        a.productId === target.productId)),
        );

        if (!rules.length) continue;

        const excludeFirst = (x: TaxAssignment) => (x.effect === 'EXCLUDE' ? 0 : 1);

        const winner = [...rules].sort(
            (a, b) =>
                b.priority - a.priority ||
                SPECIFICITY[b.scope] - SPECIFICITY[a.scope] ||
                excludeFirst(a) - excludeFirst(b),
        )[0];

        if (winner.effect === 'APPLY') {
            result.push({ tax, rate: rate.value });
        }
    }

    return result;
}

export const sumRates = (taxes: ResolvedTax[]) =>
    taxes.reduce((sum, t) => sum + t.rate, 0);
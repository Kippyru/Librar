import { useQuery, useQueryClient } from '@tanstack/react-query';

import { taxService } from '../services/taxService';
import { taxRateService } from '../services/taxRateService';
import { taxAssignmentService } from '../services/taxAssignmentService';
import type { TaxCatalog } from '../utils/taxResolver';

export const TAX_CATALOG_KEY = ['tax-catalog'] as const;

/**
 * Carga UNA vez impuestos + tasas + reglas y lo cachea.
 * Lo usan la página de impuestos, la de productos y el formulario de precios,
 * así todo el sistema comparte la misma fuente.
 * (Mejor todavía: un endpoint /api/tax/catalog que devuelva todo junto.)
 */
export function useTaxCatalog() {
    return useQuery({
        queryKey: TAX_CATALOG_KEY,
        staleTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        queryFn: async (): Promise<TaxCatalog> => {
            const taxes = await taxService.getAll();

            const entries = await Promise.all(
                taxes.map(async (tax) => {
                    const [rates, assignments] = await Promise.all([
                        taxRateService.getAll(tax.id),
                        taxAssignmentService.getByTax(tax.id),
                    ]);
                    return { id: tax.id, rates, assignments };
                }),
            );

            return {
                taxes,
                rates: Object.fromEntries(entries.map((e) => [e.id, e.rates])),
                assignments: Object.fromEntries(entries.map((e) => [e.id, e.assignments])),
            };
        },
    });
}

// Después de cualquier cambio en impuestos/tasas/reglas
export function useInvalidateTaxCatalog() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: TAX_CATALOG_KEY });
}
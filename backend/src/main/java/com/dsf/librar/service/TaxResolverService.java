package com.dsf.librar.service;

import com.dsf.librar.entity.records.TaxRuleView;
import com.dsf.librar.enums.TaxOperation;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Única fuente de verdad para saber qué impuestos le tocan a un producto.
 *
 * Uso típico: se arma UN contexto (2 queries) y se resuelve cada producto en memoria.
 *
 *   TaxContext ctx = taxResolverService.context(TaxOperation.SALE, LocalDate.now());
 *   List<AppliedTax> taxes = taxResolverService.resolve(ctx, productId, categoryId);
 */
public interface TaxResolverService {

    TaxContext context(TaxOperation operation, LocalDate date);

    List<AppliedTax> resolve(TaxContext context, Long productId, Long categoryId);

    /** Impuesto que aplica, con la tasa vigente en la fecha del contexto. */
    record AppliedTax(Long taxId, String code, String name, BigDecimal rate) {
    }

    /** Tasas vigentes por impuesto + reglas activas agrupadas por impuesto. */
    record TaxContext(
            Map<Long, AppliedTax> ratesByTax,
            Map<Long, List<TaxRuleView>> rulesByTax
    ) {
    }
}

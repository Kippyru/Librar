package com.dsf.librar.service.impl;

import com.dsf.librar.entity.Tax;
import com.dsf.librar.entity.TaxRate;
import com.dsf.librar.entity.records.TaxRuleView;
import com.dsf.librar.enums.TaxAssignmentEffect;
import com.dsf.librar.enums.TaxAssignmentScope;
import com.dsf.librar.enums.TaxOperation;
import com.dsf.librar.repository.TaxAssignmentRepository;
import com.dsf.librar.repository.TaxRateRepository;
import com.dsf.librar.service.TaxResolverService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Regla de resolución (por cada impuesto activo con tasa vigente):
 *  1) Entre las reglas que matchean gana la de MAYOR prioridad.
 *  2) Si empatan, la más específica: PRODUCT > CATEGORY > GLOBAL.
 *  3) Si siguen empatadas, EXCLUDE gana sobre APPLY.
 *  Si la ganadora es APPLY el impuesto se aplica; si es EXCLUDE o no hay reglas, no.
 *
 * El front (utils/taxResolver.ts) replica esta misma lógica para la vista previa del formulario.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TaxResolverServiceImpl implements TaxResolverService {

    private static final Comparator<TaxRuleView> PRECEDENCE =
            Comparator.comparingInt((TaxRuleView rule) -> rule.priority())
                    .thenComparingInt(rule -> specificity(rule.scope()))
                    .thenComparingInt(rule -> rule.effect() == TaxAssignmentEffect.EXCLUDE ? 1 : 0);

    private final TaxRateRepository taxRateRepository;
    private final TaxAssignmentRepository taxAssignmentRepository;

    @Override
    public TaxContext context(TaxOperation operation, LocalDate date) {

        Map<Long, AppliedTax> ratesByTax = new HashMap<>();

        for (TaxRate rate : taxRateRepository.findCurrentRates(date)) {
            Tax tax = rate.getTax();

            ratesByTax.put(
                    tax.getId(),
                    new AppliedTax(tax.getId(), tax.getCode(), tax.getName(), rate.getValue())
            );
        }

        // Una regla para BOTH vale tanto para venta como para compra
        Set<TaxOperation> operations = EnumSet.of(operation, TaxOperation.BOTH);

        Map<Long, List<TaxRuleView>> rulesByTax = taxAssignmentRepository
                .findActiveRules(operations, date)
                .stream()
                .collect(Collectors.groupingBy(TaxRuleView::taxId));

        return new TaxContext(ratesByTax, rulesByTax);
    }

    @Override
    public List<AppliedTax> resolve(TaxContext context, Long productId, Long categoryId) {

        List<AppliedTax> applied = new ArrayList<>();

        for (AppliedTax taxWithRate : context.ratesByTax().values()) {

            context.rulesByTax()
                    .getOrDefault(taxWithRate.taxId(), List.of())
                    .stream()
                    .filter(rule -> matches(rule, productId, categoryId))
                    .max(PRECEDENCE)
                    .filter(rule -> rule.effect() == TaxAssignmentEffect.APPLY)
                    .ifPresent(rule -> applied.add(taxWithRate));
        }

        applied.sort(Comparator.comparing(AppliedTax::name));

        return applied;
    }

    private boolean matches(TaxRuleView rule, Long productId, Long categoryId) {
        return switch (rule.scope()) {
            case GLOBAL -> true;
            case CATEGORY -> rule.categoryId() != null && rule.categoryId().equals(categoryId);
            case PRODUCT -> rule.productId() != null && rule.productId().equals(productId);
        };
    }

    private static int specificity(TaxAssignmentScope scope) {
        return switch (scope) {
            case GLOBAL -> 1;
            case CATEGORY -> 2;
            case PRODUCT -> 3;
        };
    }
}
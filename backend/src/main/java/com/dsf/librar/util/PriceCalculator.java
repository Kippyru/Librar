package com.dsf.librar.util;

import com.dsf.librar.service.TaxResolverService.AppliedTax;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Única fórmula de precio final. La usan el POS (listado) y la venta (cobro),
 * así lo que se muestra y lo que se cobra nunca pueden diferir.
 *
 *   final = neto * (1 + suma de tasas / 100)
 */
public final class PriceCalculator {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    // Mismo criterio que utils/pricing.ts (snap) del front.
    // El neto se guarda con 2 decimales, entonces un final "redondo" ($1500) puede
    // volver como 1499,99. Si queda a <= 1,5 centavos de un entero, se usa el entero.
    private static final BigDecimal SNAP_TOLERANCE = new BigDecimal("0.015");

    private PriceCalculator() {
    }

    public static BigDecimal totalRate(List<AppliedTax> taxes) {
        return taxes.stream()
                .map(AppliedTax::rate)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public static BigDecimal finalUnitPrice(BigDecimal netUnitPrice, BigDecimal taxRatePct) {

        BigDecimal gross = netUnitPrice
                .multiply(HUNDRED.add(taxRatePct))
                .divide(HUNDRED, 8, RoundingMode.HALF_UP);

        BigDecimal whole = gross.setScale(0, RoundingMode.HALF_UP);

        if (gross.subtract(whole).abs().compareTo(SNAP_TOLERANCE) <= 0) {
            return whole.setScale(2);
        }

        return gross.setScale(2, RoundingMode.HALF_UP);
    }
}
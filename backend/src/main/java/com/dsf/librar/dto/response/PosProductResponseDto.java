package com.dsf.librar.dto.response;

import java.math.BigDecimal;

// Lo que ve el POS: sin costo de compra (un cajero no necesita ese dato).
public record PosProductResponseDto(
        Long id,
        String barcode,
        String name,
        BigDecimal sellingPrice, // neto, sin impuestos
        BigDecimal taxRate,      // % total de impuestos aplicados
        BigDecimal finalPrice ,   // precio al público: es el que se cobra
        Integer stockAvailable
) {
}
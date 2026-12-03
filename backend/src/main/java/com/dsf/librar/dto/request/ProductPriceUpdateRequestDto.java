package com.dsf.librar.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

public record ProductPriceUpdateRequestDto(

        @NotNull
        Long id,

        @NotNull
        @PositiveOrZero
        BigDecimal purchasePrice,

        @NotNull
        @PositiveOrZero
        BigDecimal sellingPrice
) {
}
package com.dsf.librar.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StockAddRequestDto(

        @NotNull
        Long productId,

        @NotNull
        @Min(value = 1, message = "La cantidad debe ser mayor a cero")
        Integer quantity
) {
}

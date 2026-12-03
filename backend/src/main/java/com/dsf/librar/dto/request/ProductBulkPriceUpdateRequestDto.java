package com.dsf.librar.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

// Se usa un wrapper (en vez de List<...> suelta) para que @Valid cascadee
// de forma confiable a cada elemento.
public record ProductBulkPriceUpdateRequestDto(

        @NotEmpty
        @Size(max = 5000)
        List<@Valid ProductPriceUpdateRequestDto> items
) {
}
package com.product.service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotBlank @Size(max = 200) String name,
        @Size(max = 2000) String description,
        @NotNull @DecimalMin("0.01") BigDecimal price,
        @NotNull @Min(0) Integer stockQuantity,
        @Size(max = 100) String category,
        @Size(max = 500) String imageUrl,
        /** Up to 8 pictures; the first one becomes the cover. If omitted, imageUrl (if any) is used as the only picture. */
        @Size(max = 8) List<@Size(max = 500) String> images
)
{
}

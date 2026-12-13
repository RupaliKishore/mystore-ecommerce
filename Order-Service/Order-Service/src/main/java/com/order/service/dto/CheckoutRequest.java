package com.order.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
        @NotNull Long userId,
        @NotBlank @Size(max = 500) String shippingAddress,
        @NotBlank @Pattern(regexp = "(?i)CARD|UPI|NET_BANKING|COD",
                message = "must be one of CARD, UPI, NET_BANKING, COD") String paymentMethod,
        String paymentToken
)
{
}

package com.payment.service.dto;

import com.payment.service.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * paymentToken stands in for a card/UPI token from a real gateway. NEVER send raw card numbers.
 * In this simulated service the token "FAIL" forces a declined payment (handy for testing).
 */
public record PaymentRequest(
        @NotNull Long orderId,
        @NotNull Long userId,
        @NotNull @DecimalMin("0.01") BigDecimal amount,
        @NotNull PaymentMethod method,
        String paymentToken
)
{
}

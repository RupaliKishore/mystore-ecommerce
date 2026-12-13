package com.payment.service.dto;

import com.payment.service.entity.PaymentMethod;
import com.payment.service.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentResponse(
        Long id,
        Long orderId,
        Long userId,
        BigDecimal amount,
        PaymentMethod method,
        PaymentStatus status,
        String transactionId,
        String failureReason,
        Instant createdAt
)
{
}

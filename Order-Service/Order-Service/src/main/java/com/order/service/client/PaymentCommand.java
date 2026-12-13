package com.order.service.client;

import java.math.BigDecimal;

public record PaymentCommand(Long orderId, Long userId, BigDecimal amount, String method, String paymentToken)
{
}

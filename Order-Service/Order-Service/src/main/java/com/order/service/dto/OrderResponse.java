package com.order.service.dto;

import com.order.service.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        Long userId,
        OrderStatus status,
        BigDecimal totalAmount,
        String shippingAddress,
        String paymentMethod,
        Long paymentId,
        List<OrderItemResponse> items,
        Instant createdAt
)
{
}

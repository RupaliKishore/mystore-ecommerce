package com.cart.service.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        Long userId,
        List<CartItemResponse> items,
        int totalItems,
        BigDecimal totalAmount
)
{
}

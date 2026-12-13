package com.order.service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record CartView(Long userId, List<CartItemView> items)
{
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CartItemView(Long productId, String productName, Integer quantity)
    {
    }
}

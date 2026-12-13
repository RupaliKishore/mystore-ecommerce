package com.cart.service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.math.BigDecimal;

/** The few Product-Service fields the cart needs. */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ProductView(Long id, String name, BigDecimal price, Integer stockQuantity)
{
}

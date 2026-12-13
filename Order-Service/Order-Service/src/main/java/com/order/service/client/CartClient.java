package com.order.service.client;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class CartClient
{
    private static final String SERVICE = "Cart-Service";

    private final RestClient restClient;

    public CartClient(RestClient.Builder loadBalancedBuilder)
    {
        this.restClient = loadBalancedBuilder.baseUrl("http://" + SERVICE).build();
    }

    public CartView getCart(Long userId)
    {
        try
        {
            return restClient.get().uri("/api/carts/{userId}", userId).retrieve().body(CartView.class);
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }

    public void clearCart(Long userId)
    {
        try
        {
            restClient.delete().uri("/api/carts/{userId}", userId).retrieve().toBodilessEntity();
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }
}

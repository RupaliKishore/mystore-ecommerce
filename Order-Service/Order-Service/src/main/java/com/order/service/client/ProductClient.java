package com.order.service.client;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ProductClient
{
    private static final String SERVICE = "Product-Service";

    private final RestClient restClient;

    public ProductClient(RestClient.Builder loadBalancedBuilder)
    {
        this.restClient = loadBalancedBuilder.baseUrl("http://" + SERVICE).build();
    }

    public record StockBody(int quantity)
    {
    }

    /** Atomically takes stock; returns the product with its CURRENT price. 409 if not enough stock. */
    public ProductView reduceStock(Long productId, int quantity)
    {
        try
        {
            return restClient.post()
                    .uri("/api/products/{id}/stock/reduce", productId)
                    .body(new StockBody(quantity))
                    .retrieve()
                    .body(ProductView.class);
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }

    public void restoreStock(Long productId, int quantity)
    {
        try
        {
            restClient.post()
                    .uri("/api/products/{id}/stock/restore", productId)
                    .body(new StockBody(quantity))
                    .retrieve()
                    .toBodilessEntity();
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }
}

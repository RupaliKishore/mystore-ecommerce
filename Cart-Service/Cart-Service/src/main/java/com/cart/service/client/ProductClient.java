package com.cart.service.client;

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

    public ProductView getProduct(Long productId)
    {
        try
        {
            return restClient.get()
                    .uri("/api/products/{id}", productId)
                    .retrieve()
                    .body(ProductView.class);
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }
}

package com.order.service.client;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PaymentClient
{
    private static final String SERVICE = "Payment-Service";

    private final RestClient restClient;

    public PaymentClient(RestClient.Builder loadBalancedBuilder)
    {
        this.restClient = loadBalancedBuilder.baseUrl("http://" + SERVICE).build();
    }

    public PaymentView pay(PaymentCommand command)
    {
        try
        {
            return restClient.post().uri("/api/payments").body(command).retrieve().body(PaymentView.class);
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }

    public void refund(Long paymentId)
    {
        try
        {
            restClient.post().uri("/api/payments/{id}/refund", paymentId).retrieve().toBodilessEntity();
        }
        catch (RuntimeException ex)
        {
            throw RemoteErrors.translate(ex, SERVICE);
        }
    }
}

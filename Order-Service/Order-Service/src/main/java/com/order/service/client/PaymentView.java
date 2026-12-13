package com.order.service.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PaymentView(Long id, String status, String transactionId, String failureReason)
{
}

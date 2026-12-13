package com.payment.service.entity;

public enum PaymentStatus
{
    /** Cash on delivery: nothing collected yet. */
    PENDING,
    SUCCESS,
    FAILED,
    REFUNDED,
    /** A COD payment that was cancelled before delivery. */
    CANCELLED
}

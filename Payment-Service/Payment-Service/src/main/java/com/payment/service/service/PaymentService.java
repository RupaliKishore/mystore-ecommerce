package com.payment.service.service;

import com.payment.service.dto.PaymentRequest;
import com.payment.service.dto.PaymentResponse;
import com.payment.service.entity.Payment;
import com.payment.service.entity.PaymentMethod;
import com.payment.service.entity.PaymentStatus;
import com.payment.service.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Simulated payment processor. Replace {@link #charge} with a real gateway
 * (Razorpay, Stripe, ...) integration when going live.
 */
@Service
@RequiredArgsConstructor
public class PaymentService
{
    private static final String FAIL_TOKEN = "FAIL";

    private final PaymentRepository paymentRepository;

    @Transactional
    public PaymentResponse pay(PaymentRequest request)
    {
        // Idempotency: retrying checkout for the same order must not charge twice.
        var existing = paymentRepository.findFirstByOrderIdAndStatusIn(
                request.orderId(), Set.of(PaymentStatus.SUCCESS, PaymentStatus.PENDING));
        if (existing.isPresent())
        {
            return toResponse(existing.get());
        }

        Payment payment = new Payment();
        payment.setOrderId(request.orderId());
        payment.setUserId(request.userId());
        payment.setAmount(request.amount());
        payment.setMethod(request.method());
        payment.setTransactionId("TXN-" + UUID.randomUUID());
        charge(payment, request.paymentToken());
        return toResponse(paymentRepository.save(payment));
    }

    @Transactional(readOnly = true)
    public PaymentResponse getById(Long id)
    {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getByOrder(Long orderId)
    {
        return paymentRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getByUser(Long userId)
    {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    /** SUCCESS -> REFUNDED, COD PENDING -> CANCELLED. Anything else cannot be refunded. */
    @Transactional
    public PaymentResponse refund(Long id)
    {
        Payment payment = find(id);
        switch (payment.getStatus())
        {
            case SUCCESS -> payment.setStatus(PaymentStatus.REFUNDED);
            case PENDING -> payment.setStatus(PaymentStatus.CANCELLED);
            default -> throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Payment " + id + " is " + payment.getStatus() + " and cannot be refunded");
        }
        return toResponse(paymentRepository.save(payment));
    }

    private void charge(Payment payment, String token)
    {
        if (payment.getMethod() == PaymentMethod.COD)
        {
            payment.setStatus(PaymentStatus.PENDING);
        }
        else if (FAIL_TOKEN.equalsIgnoreCase(token))
        {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Payment declined by the bank");
        }
        else
        {
            payment.setStatus(PaymentStatus.SUCCESS);
        }
    }

    private Payment find(Long id)
    {
        return paymentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found: " + id));
    }

    private PaymentResponse toResponse(Payment p)
    {
        return new PaymentResponse(p.getId(), p.getOrderId(), p.getUserId(), p.getAmount(), p.getMethod(),
                p.getStatus(), p.getTransactionId(), p.getFailureReason(), p.getCreatedAt());
    }
}

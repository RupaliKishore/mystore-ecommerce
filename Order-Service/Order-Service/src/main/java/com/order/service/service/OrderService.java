package com.order.service.service;

import com.order.service.client.CartClient;
import com.order.service.client.CartView;
import com.order.service.client.PaymentClient;
import com.order.service.client.PaymentCommand;
import com.order.service.client.PaymentView;
import com.order.service.client.ProductClient;
import com.order.service.client.ProductView;
import com.order.service.dto.CheckoutRequest;
import com.order.service.dto.OrderItemResponse;
import com.order.service.dto.OrderResponse;
import com.order.service.entity.CustomerOrder;
import com.order.service.entity.OrderItem;
import com.order.service.entity.OrderStatus;
import com.order.service.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Checkout flow (a simple orchestrated saga):
 *   1. read the cart                         (Cart-Service)
 *   2. take stock for every line             (Product-Service)  -> on failure: give back what was taken
 *   3. save the order as PENDING
 *   4. charge the payment                    (Payment-Service)  -> on failure: PAYMENT_FAILED + give stock back
 *   5. mark CONFIRMED and clear the cart
 *
 * Remote calls are deliberately NOT wrapped in one DB transaction - a database transaction
 * cannot roll back another service, so each step has an explicit compensation instead.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderService
{
    private final OrderRepository orderRepository;
    private final CartClient cartClient;
    private final ProductClient productClient;
    private final PaymentClient paymentClient;

    public OrderResponse checkout(CheckoutRequest request)
    {
        CartView cart = cartClient.getCart(request.userId());
        if (cart == null || cart.items() == null || cart.items().isEmpty())
        {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }

        // Step 2: reserve stock. The price comes back from Product-Service (current price),
        // so a stale price stored in the cart is never charged.
        CustomerOrder order = new CustomerOrder();
        order.setUserId(request.userId());
        order.setShippingAddress(request.shippingAddress().trim());
        order.setPaymentMethod(request.paymentMethod().toUpperCase());

        BigDecimal total = BigDecimal.ZERO;
        try
        {
            for (CartView.CartItemView line : cart.items())
            {
                ProductView product = productClient.reduceStock(line.productId(), line.quantity());

                OrderItem item = new OrderItem();
                item.setOrder(order);
                item.setProductId(line.productId());
                item.setProductName(product.name());
                item.setUnitPrice(product.price());
                item.setQuantity(line.quantity());
                order.getItems().add(item);

                total = total.add(product.price().multiply(BigDecimal.valueOf(line.quantity())));
            }
        }
        catch (RuntimeException ex)
        {
            restock(order);          // give back whatever was already taken
            throw ex;
        }

        // Step 3: persist
        order.setTotalAmount(total);
        order.setStatus(OrderStatus.PENDING);
        order = orderRepository.save(order);

        // Step 4: payment
        PaymentView payment;
        try
        {
            payment = paymentClient.pay(new PaymentCommand(order.getId(), order.getUserId(),
                    order.getTotalAmount(), order.getPaymentMethod(), request.paymentToken()));
        }
        catch (RuntimeException ex)
        {
            failOrder(order);
            throw ex;
        }

        order.setPaymentId(payment.id());
        if ("FAILED".equals(payment.status()))
        {
            failOrder(order);
            String reason = payment.failureReason() == null ? "Payment failed" : payment.failureReason();
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED,
                    reason + " (order " + order.getId() + " was not placed)");
        }

        // Step 5: confirmed (online payment succeeded, or COD accepted)
        order.setStatus(OrderStatus.CONFIRMED);
        order = orderRepository.save(order);
        try
        {
            cartClient.clearCart(order.getUserId());
        }
        catch (RuntimeException ex)
        {
            log.warn("Order {} confirmed but the cart of user {} could not be cleared: {}",
                    order.getId(), order.getUserId(), ex.getMessage());
        }
        return toResponse(order);
    }

    public OrderResponse getById(Long id)
    {
        return toResponse(find(id));
    }

    public List<OrderResponse> getByUser(Long userId)
    {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    public List<OrderResponse> getAll()
    {
        return orderRepository.findAll().stream().map(this::toResponse).toList();
    }

    /** Admin flow: CONFIRMED -> SHIPPED -> DELIVERED. Cancelling has its own endpoint. */
    public OrderResponse updateStatus(Long id, OrderStatus newStatus)
    {
        CustomerOrder order = find(id);
        boolean allowed = (order.getStatus() == OrderStatus.CONFIRMED && newStatus == OrderStatus.SHIPPED)
                || (order.getStatus() == OrderStatus.SHIPPED && newStatus == OrderStatus.DELIVERED);
        if (!allowed)
        {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot change order status from " + order.getStatus() + " to " + newStatus);
        }
        order.setStatus(newStatus);
        return toResponse(orderRepository.save(order));
    }

    public OrderResponse cancel(Long id)
    {
        CustomerOrder order = find(id);
        if (order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.CONFIRMED)
        {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Order is " + order.getStatus() + " and can no longer be cancelled");
        }

        if (order.getPaymentId() != null)
        {
            try
            {
                paymentClient.refund(order.getPaymentId());
            }
            catch (ResponseStatusException ex)
            {
                // 409 = nothing to refund (already refunded / failed); anything else aborts the cancel
                if (ex.getStatusCode().value() != HttpStatus.CONFLICT.value())
                {
                    throw ex;
                }
            }
        }
        restock(order);
        order.setStatus(OrderStatus.CANCELLED);
        return toResponse(orderRepository.save(order));
    }

    private void failOrder(CustomerOrder order)
    {
        restock(order);
        order.setStatus(OrderStatus.PAYMENT_FAILED);
        orderRepository.save(order);
    }

    /** Best effort: one failed restock is logged and must not stop the others. */
    private void restock(CustomerOrder order)
    {
        for (OrderItem item : new ArrayList<>(order.getItems()))
        {
            try
            {
                productClient.restoreStock(item.getProductId(), item.getQuantity());
            }
            catch (RuntimeException ex)
            {
                log.error("Could not restore {} x product {} (order {}): {}",
                        item.getQuantity(), item.getProductId(), order.getId(), ex.getMessage());
            }
        }
    }

    private CustomerOrder find(Long id)
    {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: " + id));
    }

    private OrderResponse toResponse(CustomerOrder o)
    {
        List<OrderItemResponse> items = o.getItems().stream()
                .map(i -> new OrderItemResponse(i.getProductId(), i.getProductName(), i.getUnitPrice(),
                        i.getQuantity(), i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()))))
                .toList();
        return new OrderResponse(o.getId(), o.getUserId(), o.getStatus(), o.getTotalAmount(),
                o.getShippingAddress(), o.getPaymentMethod(), o.getPaymentId(), items, o.getCreatedAt());
    }
}

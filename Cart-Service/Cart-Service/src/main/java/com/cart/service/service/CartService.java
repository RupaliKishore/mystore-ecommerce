package com.cart.service.service;

import com.cart.service.client.ProductClient;
import com.cart.service.client.ProductView;
import com.cart.service.dto.AddItemRequest;
import com.cart.service.dto.CartItemResponse;
import com.cart.service.dto.CartResponse;
import com.cart.service.dto.UpdateQuantityRequest;
import com.cart.service.entity.Cart;
import com.cart.service.entity.CartItem;
import com.cart.service.repository.CartRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Note: remote calls to Product-Service are made outside any DB transaction on purpose,
 * so a slow product lookup never holds a database connection open. Cart items are loaded
 * eagerly, so no lazy-loading session is needed.
 */
@Service
@RequiredArgsConstructor
public class CartService
{
    private final CartRepository cartRepository;
    private final ProductClient productClient;

    public CartResponse getCart(Long userId)
    {
        return cartRepository.findByUserId(userId)
                .map(this::toResponse)
                .orElseGet(() -> new CartResponse(userId, List.of(), 0, BigDecimal.ZERO));
    }

    public CartResponse addItem(Long userId, AddItemRequest request)
    {
        ProductView product = productClient.getProduct(request.productId());

        Cart cart = cartRepository.findByUserId(userId).orElseGet(() -> newCart(userId));
        CartItem item = cart.findItem(request.productId());
        int newQuantity = (item == null ? 0 : item.getQuantity()) + request.quantity();
        ensureStock(product, newQuantity);

        if (item == null)
        {
            item = new CartItem();
            item.setCart(cart);
            item.setProductId(product.id());
            cart.getItems().add(item);
        }
        item.setProductName(product.name());
        item.setUnitPrice(product.price());
        item.setQuantity(newQuantity);
        return save(cart);
    }

    public CartResponse updateQuantity(Long userId, Long productId, UpdateQuantityRequest request)
    {
        Cart cart = requireCart(userId);
        CartItem item = requireItem(cart, productId);

        ProductView product = productClient.getProduct(productId);
        ensureStock(product, request.quantity());

        item.setProductName(product.name());
        item.setUnitPrice(product.price());
        item.setQuantity(request.quantity());
        return save(cart);
    }

    public CartResponse removeItem(Long userId, Long productId)
    {
        Cart cart = requireCart(userId);
        CartItem item = requireItem(cart, productId);
        cart.getItems().remove(item);
        return save(cart);
    }

    /** Also called by Order-Service after a successful checkout. */
    public void clear(Long userId)
    {
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            save(cart);
        });
    }

    private Cart newCart(Long userId)
    {
        Cart cart = new Cart();
        cart.setUserId(userId);
        return cart;
    }

    private Cart requireCart(Long userId)
    {
        return cartRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cart is empty"));
    }

    private CartItem requireItem(Cart cart, Long productId)
    {
        CartItem item = cart.findItem(productId);
        if (item == null)
        {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product " + productId + " is not in the cart");
        }
        return item;
    }

    private void ensureStock(ProductView product, int quantity)
    {
        if (product.stockQuantity() == null || product.stockQuantity() < quantity)
        {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only " + (product.stockQuantity() == null ? 0 : product.stockQuantity())
                            + " units of '" + product.name() + "' available");
        }
    }

    private CartResponse save(Cart cart)
    {
        cart.setUpdatedAt(Instant.now());
        return toResponse(cartRepository.save(cart));
    }

    private CartResponse toResponse(Cart cart)
    {
        List<CartItemResponse> items = cart.getItems().stream()
                .map(i -> new CartItemResponse(i.getProductId(), i.getProductName(), i.getUnitPrice(),
                        i.getQuantity(), i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()))))
                .toList();
        int totalItems = items.stream().mapToInt(CartItemResponse::quantity).sum();
        BigDecimal total = items.stream().map(CartItemResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponse(cart.getUserId(), items, totalItems, total);
    }
}

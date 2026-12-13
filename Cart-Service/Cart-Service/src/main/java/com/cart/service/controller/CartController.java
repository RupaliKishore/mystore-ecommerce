package com.cart.service.controller;

import com.cart.service.dto.AddItemRequest;
import com.cart.service.dto.CartResponse;
import com.cart.service.dto.UpdateQuantityRequest;
import com.cart.service.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/carts")
@RequiredArgsConstructor
public class CartController
{
    private final CartService cartService;

    @GetMapping("/{userId}")
    public ResponseEntity<CartResponse> getCart(@PathVariable Long userId)
    {
        return ResponseEntity.ok(cartService.getCart(userId));
    }

    @PostMapping("/{userId}/items")
    public ResponseEntity<CartResponse> addItem(@PathVariable Long userId, @Valid @RequestBody AddItemRequest request)
    {
        return ResponseEntity.ok(cartService.addItem(userId, request));
    }

    @PutMapping("/{userId}/items/{productId}")
    public ResponseEntity<CartResponse> updateQuantity(@PathVariable Long userId, @PathVariable Long productId,
                                                       @Valid @RequestBody UpdateQuantityRequest request)
    {
        return ResponseEntity.ok(cartService.updateQuantity(userId, productId, request));
    }

    @DeleteMapping("/{userId}/items/{productId}")
    public ResponseEntity<CartResponse> removeItem(@PathVariable Long userId, @PathVariable Long productId)
    {
        return ResponseEntity.ok(cartService.removeItem(userId, productId));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> clear(@PathVariable Long userId)
    {
        cartService.clear(userId);
        return ResponseEntity.noContent().build();
    }
}

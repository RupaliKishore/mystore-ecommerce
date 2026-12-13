package com.product.service.controller;

import com.product.service.dto.ProductRequest;
import com.product.service.dto.ProductResponse;
import com.product.service.dto.StockRequest;
import com.product.service.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController
{
    private final ProductService productService;

    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest request)
    {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(request));
    }

    /** GET /api/products?q=phone   or   GET /api/products?category=Electronics */
    @GetMapping
    public ResponseEntity<List<ProductResponse>> list(@RequestParam(required = false) String q,
                                                      @RequestParam(required = false) String category)
    {
        return ResponseEntity.ok(productService.list(q, category));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> get(@PathVariable Long id)
    {
        return ResponseEntity.ok(productService.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> update(@PathVariable Long id, @Valid @RequestBody ProductRequest request)
    {
        return ResponseEntity.ok(productService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id)
    {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ---- internal endpoints used by Order-Service ----

    @PostMapping("/{id}/stock/reduce")
    public ResponseEntity<ProductResponse> reduceStock(@PathVariable Long id, @Valid @RequestBody StockRequest request)
    {
        return ResponseEntity.ok(productService.reduceStock(id, request.quantity()));
    }

    @PostMapping("/{id}/stock/restore")
    public ResponseEntity<ProductResponse> restoreStock(@PathVariable Long id, @Valid @RequestBody StockRequest request)
    {
        return ResponseEntity.ok(productService.restoreStock(id, request.quantity()));
    }
}

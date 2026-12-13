package com.product.service.service;

import com.product.service.dto.ProductRequest;
import com.product.service.dto.ProductResponse;
import com.product.service.entity.Product;
import com.product.service.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService
{
    private final ProductRepository productRepository;

    @Transactional
    public ProductResponse create(ProductRequest request)
    {
        Product product = new Product();
        apply(product, request);
        return toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request)
    {
        Product product = find(id);
        apply(product, request);
        return toResponse(productRepository.save(product));
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(Long id)
    {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> list(String query, String category)
    {
        List<Product> products;
        if (query != null && !query.isBlank())
        {
            products = productRepository.findByNameContainingIgnoreCase(query.trim());
        }
        else if (category != null && !category.isBlank())
        {
            products = productRepository.findByCategoryIgnoreCase(category.trim());
        }
        else
        {
            products = productRepository.findAll();
        }
        return products.stream().map(this::toResponse).toList();
    }

    @Transactional
    public void delete(Long id)
    {
        if (!productRepository.existsById(id))
        {
            throw notFound(id);
        }
        productRepository.deleteById(id);
    }

    /** Called by Order-Service at checkout. */
    @Transactional
    public ProductResponse reduceStock(Long id, int quantity)
    {
        if (productRepository.decreaseStock(id, quantity) == 0)
        {
            if (!productRepository.existsById(id))
            {
                throw notFound(id);
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient stock for product " + id);
        }
        return toResponse(find(id));
    }

    /** Called by Order-Service when an order is cancelled or payment fails. */
    @Transactional
    public ProductResponse restoreStock(Long id, int quantity)
    {
        if (productRepository.increaseStock(id, quantity) == 0)
        {
            throw notFound(id);
        }
        return toResponse(find(id));
    }

    private Product find(Long id)
    {
        return productRepository.findById(id).orElseThrow(() -> notFound(id));
    }

    private ResponseStatusException notFound(Long id)
    {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + id);
    }

    private void apply(Product product, ProductRequest request)
    {
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setStockQuantity(request.stockQuantity());
        product.setCategory(request.category());

        // Pictures: use the list when given, otherwise the single imageUrl. The first one is the cover.
        List<String> pictures = new ArrayList<>();
        if (request.images() != null)
        {
            request.images().stream()
                    .filter(url -> url != null && !url.isBlank())
                    .map(String::trim)
                    .forEach(pictures::add);
        }
        if (pictures.isEmpty() && request.imageUrl() != null && !request.imageUrl().isBlank())
        {
            pictures.add(request.imageUrl().trim());
        }
        product.getImages().clear();
        product.getImages().addAll(pictures);
        product.setImageUrl(pictures.isEmpty() ? null : pictures.get(0));
    }

    private ProductResponse toResponse(Product p)
    {
        return new ProductResponse(p.getId(), p.getName(), p.getDescription(), p.getPrice(),
                p.getStockQuantity(), p.getCategory(), p.getImageUrl(), new ArrayList<>(p.getImages()),
                p.getCreatedAt(), p.getUpdatedAt());
    }
}

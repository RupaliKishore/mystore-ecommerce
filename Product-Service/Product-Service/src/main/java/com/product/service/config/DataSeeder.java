package com.product.service.config;

import com.product.service.entity.Product;
import com.product.service.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

/** Inserts a few demo products on first start so the frontend has something to show. */
@Configuration
public class DataSeeder
{
    @Bean
    CommandLineRunner seedProducts(ProductRepository repository)
    {
        return args -> {
            if (repository.count() > 0)
            {
                return;
            }
            repository.save(product("Wireless Mouse", "Ergonomic 2.4GHz wireless mouse", "799.00", 50, "Electronics"));
            repository.save(product("Mechanical Keyboard", "Blue-switch mechanical keyboard", "2499.00", 30, "Electronics"));
            repository.save(product("Running Shoes", "Lightweight everyday running shoes", "1999.00", 40, "Fashion"));
            repository.save(product("Cotton T-Shirt", "100% cotton, regular fit", "399.00", 100, "Fashion"));
            repository.save(product("Java: The Complete Reference", "Programming reference book", "699.00", 25, "Books"));
        };
    }

    private Product product(String name, String description, String price, int stock, String category)
    {
        Product p = new Product();
        p.setName(name);
        p.setDescription(description);
        p.setPrice(new BigDecimal(price));
        p.setStockQuantity(stock);
        p.setCategory(category);
        return p;
    }
}

package com.product.service.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/**
 * Stores uploaded product pictures on disk (folder set by app.upload-dir) and serves them back.
 * The returned url (e.g. /api/products/images/<uuid>.png) is what gets saved in Product.imageUrl.
 */
@RestController
@RequestMapping("/api/products/images")
public class ProductImageController
{
    private static final Set<String> ALLOWED = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private static final Pattern STORED_NAME = Pattern.compile("[0-9a-f\\-]{36}\\.(jpg|jpeg|png|webp|gif)");

    private final Path uploadDir;

    public ProductImageController(@Value("${app.upload-dir:uploads}") String dir) throws IOException
    {
        this.uploadDir = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) throws IOException
    {
        String ext = extensionOf(file.getOriginalFilename());
        String type = file.getContentType();
        if (file.isEmpty() || ext == null || !ALLOWED.contains(ext) || type == null || !type.startsWith("image/"))
        {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Upload a JPG, PNG, WEBP or GIF image");
        }
        String name = UUID.randomUUID() + "." + ext;
        try (InputStream in = file.getInputStream())
        {
            Files.copy(in, uploadDir.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", "/api/products/images/" + name));
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<Resource> get(@PathVariable String filename)
    {
        // Only names we generated ourselves are served: blocks ../ path tricks.
        if (!STORED_NAME.matcher(filename).matches())
        {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }
        Path file = uploadDir.resolve(filename).normalize();
        if (!file.startsWith(uploadDir) || !Files.isRegularFile(file))
        {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }
        return ResponseEntity.ok()
                .contentType(mediaTypeOf(extensionOf(filename)))
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .body(new FileSystemResource(file));
    }

    private static String extensionOf(String name)
    {
        if (name == null || !name.contains("."))
        {
            return null;
        }
        return name.substring(name.lastIndexOf('.') + 1).toLowerCase();
    }

    private static MediaType mediaTypeOf(String ext)
    {
        return switch (ext == null ? "" : ext)
        {
            case "png" -> MediaType.IMAGE_PNG;
            case "gif" -> MediaType.IMAGE_GIF;
            case "webp" -> MediaType.parseMediaType("image/webp");
            default -> MediaType.IMAGE_JPEG;
        };
    }
}

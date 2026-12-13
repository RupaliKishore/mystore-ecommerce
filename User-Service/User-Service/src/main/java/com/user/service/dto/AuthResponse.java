package com.user.service.dto;

public record AuthResponse(
        String message,
        UserResponse user
)
{
}

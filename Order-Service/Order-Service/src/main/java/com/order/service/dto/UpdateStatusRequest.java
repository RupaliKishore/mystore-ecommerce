package com.order.service.dto;

import com.order.service.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(@NotNull OrderStatus status)
{
}

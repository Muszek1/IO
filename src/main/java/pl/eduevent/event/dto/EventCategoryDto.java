package pl.eduevent.event.dto;

import java.util.UUID;

public record EventCategoryDto(
        UUID id,
        String name,
        String description
) {
}

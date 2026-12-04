package pl.eduevent.catalog.model;

import java.time.LocalDateTime;
import java.util.UUID;

public record EventData(
        UUID id,
        String title,
        String description,
        LocalDateTime startTime,
        String location,
        UUID categoryId,
        String categoryName,
        UUID organizerId,
        String speaker,
        String status
) {}
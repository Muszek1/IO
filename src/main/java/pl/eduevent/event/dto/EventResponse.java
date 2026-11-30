package pl.eduevent.event.dto;

import pl.eduevent.event.model.EventStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record EventResponse(
        UUID id,
        String title,
        String description,
        LocalDate date,
        LocalTime time,
        Integer durationMinutes,
        String location,
        String speaker,
        Integer capacity,
        Integer registeredCount,
        Integer availableSeats,
        EventStatus status,
        UUID organizerId,
        EventCategoryDto category,
        Instant createdAt,
        Instant updatedAt
) {
}

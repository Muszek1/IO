package pl.eduevent.event.dto;

import org.springframework.stereotype.Component;
import pl.eduevent.event.model.Event;
import pl.eduevent.event.model.EventCategory;
import pl.eduevent.event.model.EventStatus;

import java.util.UUID;

@Component
public class EventMapper {

    public Event toEntity(EventCreateRequest request, EventCategory category, UUID organizerId) {
        return Event.builder()
                .title(request.title().trim())
                .description(request.description())
                .date(request.date())
                .time(request.time())
                .durationMinutes(request.durationMinutes() != null ? request.durationMinutes() : 60)
                .location(request.location().trim())
                .speaker(request.speaker() != null ? request.speaker().trim() : null)
                .capacity(request.capacity())
                .status(EventStatus.DRAFT)
                .organizerId(organizerId)
                .category(category)
                .build();
    }

    public void updateEntity(Event event, EventUpdateRequest request, EventCategory category) {
        event.setTitle(request.title().trim());
        event.setDescription(request.description());
        event.setDate(request.date());
        event.setTime(request.time());
        if (request.durationMinutes() != null) {
            event.setDurationMinutes(request.durationMinutes());
        }
        event.setLocation(request.location().trim());
        event.setSpeaker(request.speaker() != null ? request.speaker().trim() : null);
        event.setCapacity(request.capacity());
        event.setCategory(category);
    }

    public EventResponse toResponse(Event event, int registeredCount) {
        int availableSeats = Math.max(0, event.getCapacity() - registeredCount);
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getDate(),
                event.getTime(),
                event.getDurationMinutes(),
                event.getLocation(),
                event.getSpeaker(),
                event.getCapacity(),
                registeredCount,
                availableSeats,
                event.getStatus(),
                event.getOrganizerId(),
                toCategoryDto(event.getCategory()),
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }

    public EventCategoryDto toCategoryDto(EventCategory category) {
        if (category == null) {
            return null;
        }
        return new EventCategoryDto(
                category.getId(),
                category.getName(),
                category.getDescription()
        );
    }
}

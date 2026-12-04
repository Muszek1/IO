package pl.eduevent.catalog.model;

public record CatalogEvent (
        EventData event,
        OrganizerData organizer,
        int availableSeats
){}
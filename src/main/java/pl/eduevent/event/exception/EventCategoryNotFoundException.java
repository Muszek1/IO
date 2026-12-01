package pl.eduevent.event.exception;

import java.util.UUID;

public class EventCategoryNotFoundException extends RuntimeException {

    public EventCategoryNotFoundException(UUID categoryId) {
        super("Nie znaleziono kategorii wydarzenia o identyfikatorze: " + categoryId);
    }
}

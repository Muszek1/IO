package pl.eduevent.event.exception;

import java.util.UUID;

public class EventNotFoundException extends RuntimeException {

    public EventNotFoundException(UUID eventId) {
        super("Nie znaleziono wydarzenia o identyfikatorze: " + eventId);
    }
}

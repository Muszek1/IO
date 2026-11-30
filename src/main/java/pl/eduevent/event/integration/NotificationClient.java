package pl.eduevent.event.integration;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Kontrakt komunikacji z Modułem 7 (Powiadomienia i komunikacja z uczestnikami).
 */
public interface NotificationClient {

    void notifyEventPublished(UUID eventId, String title, LocalDate date);

    void notifyEventUpdated(UUID eventId, String title, LocalDate date, String location);

    void notifyEventCancelled(UUID eventId, String title);
}

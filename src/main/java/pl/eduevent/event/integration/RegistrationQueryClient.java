package pl.eduevent.event.integration;

import java.util.List;
import java.util.UUID;

/**
 * Kontrakt odczytu danych o zapisach z Modułu 4 (Zapisy uczestników i lista rezerwowa).
 */
public interface RegistrationQueryClient {

    int countConfirmedRegistrations(UUID eventId);

    List<UUID> findRegisteredUserIds(UUID eventId);
}

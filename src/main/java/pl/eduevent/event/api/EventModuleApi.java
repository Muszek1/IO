package pl.eduevent.event.api;

import pl.eduevent.event.dto.EventResponse;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Publiczny interfejs Modułu 2 udostępniany innym modułom systemu
 * (Moduł 3: Katalog, Moduł 4: Zapisy, Moduł 5: Kalendarz, Moduł 7: Powiadomienia).
 * Zapewnia separację warstwową — inne moduły nie odwołują się bezpośrednio do EventRepository.
 */
public interface EventModuleApi {

    Optional<EventResponse> findEventById(UUID eventId);

    List<EventResponse> findPublishedEvents();

    List<EventResponse> findPublishedEventsBetween(LocalDate from, LocalDate to);
}

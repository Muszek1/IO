package pl.eduevent.event.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Domyślna implementacja (stub) do czasu podpięcia właściwego Modułu 7.
 */
@Slf4j
@Component
@ConditionalOnMissingBean(NotificationClient.class)
public class LoggingNotificationClient implements NotificationClient {

    @Override
    public void notifyEventPublished(UUID eventId, String title, LocalDate date) {
        log.info("[Moduł 7 stub] Wydarzenie opublikowane: id={}, title='{}', date={}", eventId, title, date);
    }

    @Override
    public void notifyEventUpdated(UUID eventId, String title, LocalDate date, String location) {
        log.info("[Moduł 7 stub] Zaktualizowano opublikowane wydarzenie: id={}, title='{}', date={}, location='{}'",
                eventId, title, date, location);
    }

    @Override
    public void notifyEventCancelled(UUID eventId, String title) {
        log.info("[Moduł 7 stub] Odwołano/usunięto opublikowane wydarzenie: id={}, title='{}'", eventId, title);
    }
}

package pl.eduevent.event.integration;

import org.springframework.context.annotation.Fallback;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Domyślna implementacja (stub) do czasu podpięcia właściwego Modułu 4.
 */
@Component
@Fallback
public class StubRegistrationQueryClient implements RegistrationQueryClient {

    @Override
    public int countConfirmedRegistrations(UUID eventId) {
        return 0;
    }

    @Override
    public List<UUID> findRegisteredUserIds(UUID eventId) {
        return Collections.emptyList();
    }
}

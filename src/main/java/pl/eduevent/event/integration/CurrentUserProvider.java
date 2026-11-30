package pl.eduevent.event.integration;

import java.util.Optional;
import java.util.UUID;

/**
 * Kontrakt pobierania tożsamości i roli zalogowanego użytkownika z Modułu 1 (Autoryzacja).
 */
public interface CurrentUserProvider {

    Optional<UUID> getCurrentUserId();

    boolean isAdmin();

    boolean isOrganizerOrAdmin();
}

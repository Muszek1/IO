package pl.eduevent.event.integration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

/**
 * Domyślna implementacja (stub) do czasu podpięcia właściwego Modułu 1.
 * Odczytuje użytkownika ze Spring Security, a w trybie dev (bez logowania)
 * zwraca domyślne UUID organizatora (konfigurowalne przez eduevent.dev.default-organizer-id).
 */
@Component
@ConditionalOnMissingBean(CurrentUserProvider.class)
public class StubCurrentUserProvider implements CurrentUserProvider {

    private final UUID defaultOrganizerId;

    public StubCurrentUserProvider(
            @Value("${eduevent.dev.default-organizer-id:00000000-0000-0000-0000-000000000001}") UUID defaultOrganizerId
    ) {
        this.defaultOrganizerId = defaultOrganizerId;
    }

    @Override
    public Optional<UUID> getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal())) {
            try {
                return Optional.of(UUID.fromString(authentication.getName()));
            } catch (IllegalArgumentException ignored) {
                return Optional.of(defaultOrganizerId);
            }
        }
        return Optional.of(defaultOrganizerId);
    }

    @Override
    public boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return false;
        }
        return hasRole(authentication, "ROLE_ADMIN");
    }

    @Override
    public boolean isOrganizerOrAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            // Tryb dev bez skonfigurowanego Modułu 1
            return true;
        }
        return hasRole(authentication, "ROLE_ORGANIZER") || hasRole(authentication, "ROLE_ADMIN");
    }

    private boolean hasRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(role::equals);
    }
}

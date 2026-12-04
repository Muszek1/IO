package pl.eduevent.catalog.provider;

import java.util.UUID;

import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Primary
@Profile("catalog-demo & !standalone")
public class DemoAvailabilityProvider implements AvailabilityProvider {

    private static final UUID FULL_EVENT_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    @Override
    public int getAvailableSeats(UUID eventId) {
        return FULL_EVENT_ID.equals(eventId) ? 0 : 5;
    }
}
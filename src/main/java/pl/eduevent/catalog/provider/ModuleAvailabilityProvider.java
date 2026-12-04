package pl.eduevent.catalog.provider;

import java.util.UUID;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import pl.eduevent.event.api.EventModuleApi;
import pl.eduevent.event.dto.EventResponse;

@Component
@Profile("!standalone")
public class ModuleAvailabilityProvider implements AvailabilityProvider {

    private final EventModuleApi eventModuleApi;

    public ModuleAvailabilityProvider(EventModuleApi eventModuleApi) {
        this.eventModuleApi = eventModuleApi;
    }

    @Override
    public int getAvailableSeats(UUID eventId) {
        return eventModuleApi.findEventById(eventId)
                .map(EventResponse::availableSeats)
                .orElseThrow(() -> new IllegalStateException(
                        "Brak danych o wolnych miejscach dla wydarzenia " + eventId));
    }
}
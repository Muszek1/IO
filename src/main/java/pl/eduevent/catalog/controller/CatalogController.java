package pl.eduevent.catalog.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import pl.eduevent.catalog.model.CatalogEvent;
import pl.eduevent.catalog.model.CatalogQuery;
import pl.eduevent.catalog.service.CatalogService;

@RestController
@Profile("!standalone")
@RequestMapping("/api/catalog/events")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public List<CatalogEvent> search(@ModelAttribute CatalogQuery query) {
        try {
            return catalogService.search(query);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    exception.getMessage(),
                    exception
            );
        }
    }

    @GetMapping("/{eventId}")
    public CatalogEvent getEventDetails(@PathVariable("eventId") UUID eventId) {
        CatalogEvent event = catalogService.getEventDetails(eventId);

        if (event == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Nie znaleziono opublikowanego wydarzenia"
            );
        }

        return event;
    }
}
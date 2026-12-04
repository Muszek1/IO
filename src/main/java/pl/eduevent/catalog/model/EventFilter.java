package pl.eduevent.catalog.model;

public record EventFilter (
        FilterType type,
        String value
){}

package pl.eduevent.catalog.model;

public record CatalogQuery (
        String keyword,
        EventFilter filter,
        SortOrder sortOrder
){}

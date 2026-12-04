package pl.eduevent.catalog.model;

import java.util.UUID;

public record OrganizerData(
    UUID id,
    String  displayName)
{}

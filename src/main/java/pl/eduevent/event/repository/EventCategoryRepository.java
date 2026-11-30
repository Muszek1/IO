package pl.eduevent.event.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.eduevent.event.model.EventCategory;

import java.util.Optional;
import java.util.UUID;

public interface EventCategoryRepository extends JpaRepository<EventCategory, UUID> {

    Optional<EventCategory> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}

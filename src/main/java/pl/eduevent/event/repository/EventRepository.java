package pl.eduevent.event.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import pl.eduevent.event.model.Event;
import pl.eduevent.event.model.EventStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRepository extends JpaRepository<Event, UUID> {

    @EntityGraph(attributePaths = "category")
    Optional<Event> findWithCategoryById(UUID id);

    @EntityGraph(attributePaths = "category")
    List<Event> findAllByOrganizerIdOrderByDateAscTimeAsc(UUID organizerId);

    @EntityGraph(attributePaths = "category")
    List<Event> findAllByStatusOrderByDateAscTimeAsc(EventStatus status);

    @EntityGraph(attributePaths = "category")
    List<Event> findAllByStatusAndDateBetweenOrderByDateAscTimeAsc(
            EventStatus status,
            LocalDate from,
            LocalDate to
    );
}

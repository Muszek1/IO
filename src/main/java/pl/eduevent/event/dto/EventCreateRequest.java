package pl.eduevent.event.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record EventCreateRequest(
        @NotBlank(message = "Tytuł wydarzenia jest wymagany")
        @Size(max = 255, message = "Tytuł nie może przekraczać 255 znaków")
        String title,

        String description,

        @NotNull(message = "Data wydarzenia jest wymagana")
        LocalDate date,

        @NotNull(message = "Godzina wydarzenia jest wymagana")
        LocalTime time,

        @Min(value = 1, message = "Czas trwania musi wynosić co najmniej 1 minutę")
        Integer durationMinutes,

        @NotBlank(message = "Lokalizacja wydarzenia jest wymagana")
        @Size(max = 255, message = "Lokalizacja nie może przekraczać 255 znaków")
        String location,

        @Size(max = 255, message = "Nazwa prowadzącego nie może przekraczać 255 znaków")
        String speaker,

        @NotNull(message = "Limit miejsc jest wymagany")
        @Min(value = 1, message = "Limit miejsc musi być większy od 0")
        Integer capacity,

        @NotNull(message = "Kategoria wydarzenia jest wymagana")
        UUID categoryId,

        boolean publishImmediately
) {
}

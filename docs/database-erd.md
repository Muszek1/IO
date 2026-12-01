# Model bazy danych – EduEvent (PostgreSQL)

Baza danych jest zarządzana wersjonowanymi migracjami **Flyway** w katalogu `src/main/resources/db/migration/`.
Wszystkie główne tabele korzystają z identyfikatorów **UUID** (`gen_random_uuid()`), zgodnie z projektem klas Modułu 2.

## Diagram ERD

```mermaid
erDiagram
    users ||--o{ events : "organizuje (organizer_id)"
    event_categories ||--o{ events : "kategoryzuje (category_id)"
    events ||--o{ event_registrations : "posiada zapisy"
    users ||--o{ event_registrations : "zapisuje się"
    events ||--o{ attendances : "rejestruje obecność"
    users ||--o{ attendances : "uczestniczy (user_id)"
    users ||--o{ attendances : "potwierdza (confirmed_by)"
    users ||--o{ notifications : "otrzymuje"
    events ||--o{ notifications : "dotyczy"

    users {
        UUID id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR role "ADMIN | ORGANIZER | PARTICIPANT"
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    event_categories {
        UUID id PK
        VARCHAR name UK
        TEXT description
        TIMESTAMPTZ created_at
    }

    events {
        UUID id PK
        VARCHAR title
        TEXT description
        DATE event_date
        TIME event_time
        INTEGER duration_minutes
        VARCHAR location
        VARCHAR speaker
        INTEGER capacity
        VARCHAR status "DRAFT | PUBLISHED | ARCHIVED"
        UUID organizer_id FK
        UUID category_id FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    event_registrations {
        UUID id PK
        UUID event_id FK
        UUID user_id FK
        VARCHAR status "CONFIRMED | WAITLIST | CANCELLED"
        INTEGER waitlist_position
        TIMESTAMPTZ registered_at
        TIMESTAMPTZ updated_at
    }

    attendances {
        UUID id PK
        UUID event_id FK
        UUID user_id FK
        BOOLEAN present
        VARCHAR confirmation_method "MANUAL | CODE | QR"
        UUID confirmed_by FK
        TIMESTAMPTZ confirmed_at
    }

    notifications {
        UUID id PK
        UUID user_id FK
        UUID event_id FK
        VARCHAR type
        VARCHAR title
        TEXT message
        BOOLEAN is_read
        TIMESTAMPTZ created_at
    }

    system_settings {
        VARCHAR setting_key PK
        TEXT setting_value
        TEXT description
        TIMESTAMPTZ updated_at
    }
```

## Podział odpowiedzialności za tabele

| Tabela | Główny moduł | Kluczowe ograniczenia i uwagi |
|---|---|---|
| `users` | Moduł 1 (Użytkownicy i autoryzacja) | `email` unikalny; rola `GUEST` dotyczy niezalogowanych użytkowników i nie jest zapisywana w bazie |
| `event_categories` | Moduł 2 / Moduł 8 (Admin) | Słownik kategorii wydarzeń, wstępnie zasilany przez `V2__seed_initial_data.sql` |
| `events` | **Moduł 2 (Zarządzanie wydarzeniami)** | Centralna tabela systemu; `capacity > 0`, `duration_minutes > 0`, statusy `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| `event_registrations` | Moduł 4 (Zapisy i lista rezerwowa) | `UNIQUE(event_id, user_id)` blokuje wielokrotny zapis na to samo wydarzenie |
| `attendances` | Moduł 6 (Obecność i frekwencja) | `UNIQUE(event_id, user_id)`; wspiera potwierdzanie ręczne, kodem wydarzenia lub kodem QR |
| `notifications` | Moduł 7 (Powiadomienia) | Przechowuje historię powiadomień wewnątrz systemu wraz ze statusem przeczytania (`is_read`) |
| `system_settings` | Moduł 8 (Panel administracyjny) | Podstawowa konfiguracja systemu w formacie klucz–wartość |

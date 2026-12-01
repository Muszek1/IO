# Postęp implementacji Modułu 1 EduEvent

Gałąź robocza `Modul1`. Punktem wyjścia był commit `36e4fe3`, dokumentacja projektu i brak kodu backendu. Repozytorium nie zawierało instrukcji `AGENTS.md`. Szczegółowe wymagania znajdują się w `docs/MODULE_1_SPEC.md`.

| Etap | Stan przy wznowieniu | Weryfikacja i historia |
|---|---|---|
| 1. Rozpoznanie | Ukończony | Przejrzano UML modułu, architekturę i opis projektu. Brak bazowego buildu i testów. |
| 2. Model i kontrakty | Ukończony | `c66c3de` — `Add user domain model and module contracts`. Maven verify, 32 testy zaliczone. |
| 3. Persystencja | Ukończony | `230b523` — `Implement PostgreSQL persistence adapters and migration`. Maven verify, 34 testy jednostkowe i 7 integracyjnych zaliczonych na PostgreSQL 17.11. |
| 4. Uwierzytelnianie i konta | Serwisy, konfiguracja i testy w indeksie Git | Poprzednie verify zaliczyło 56 testów jednostkowych i 11 integracyjnych. Limit narzędzia przerwał próbę zapisu commita. Przy wznowieniu uruchomiono ponownie clean verify. |
| 5. Integracja i REST | Częściowo wykonany | Działają beany IAuth i IUserProfile oraz ich testy. Do wykonania adapter HTTP, konfiguracja Spring Security dla tras modułu, OpenAPI, testy REST i przykłady integracji. |
| 6. Weryfikacja i dokumentacja | Do wykonania | Potrzebne README, notatki implementacyjne, przegląd zmian i końcowy clean verify. |

## Decyzje i ograniczenia

- Java 21, Spring Boot 3.5.16 i Maven Wrapper 3.9.11. Testy integracyjne tworzą własne bazy PostgreSQL w Dockerze. Do uruchomienia aplikacji potrzebne są `DB_URL`, `DB_USERNAME` i `DB_PASSWORD`. Docelowa baza nie została utworzona.
- Własne konto wynika z sesji. Moduł wczytuje aktualną rolę z tabeli użytkowników przy autoryzacji. Sesja ma losowy UUID i czas UTC, domyślnie 24 godziny. Zmiana hasła unieważnia wszystkie sesje właściciela.
- BCrypt z kosztem 12, limit hasła 72 bajty UTF-8. Loginy i e-maile są normalizowane przed zapisem. Ostatnie słowo w konflikcie unikalności mają ograniczenia PostgreSQL.
- Transakcje zmiany hasła i logowania synchronizuje blokada wiersza konta. Testy obejmują wyścig ze starym hasłem i wycofanie zmiany po błędzie zapisu sesji.
- Do uzgodnienia z architektami pozostają nazwy tabel i numeracja migracji we wspólnym schemacie, transport i czas sesji oraz granice dostępu do wewnętrznego katalogu nazw i kontaktów.

## Wznowienie

Powtórne `mvnw.cmd clean verify` po przerwaniu sesji zakończyło się BUILD SUCCESS. Etap 4 przeszedł 56 testów jednostkowych i 11 integracyjnych, bez błędów i pominięć. Następny etap obejmuje adapter REST i OpenAPI.

Etap 4 zapisano jako `2e34a04` — `Implement authentication and account management`. Trwa etap 5. W README powstają przykłady integracji Java, równolegle powstają kontrolery i testy HTTP.

Etap 5 przeszedł `mvnw.cmd verify`: 67 testów Surefire oraz 16 integracyjnych Failsafe, wszystkie zaliczone. Pięć scenariuszy HTTP obejmuje dziewięć operacji, w tym odmowy, wylogowanie i zmianę bieżącej roli. Test OpenAPI porównał mapowania i kody sukcesu z kontrolerami. W teście dokumentacji wyłączono generowanie zbędnego hasła deweloperskiego przez automatyczną konfigurację wycinka MVC.

Sprawdzić historię i indeks Git, następnie na JDK 21 z działającym Dockerem uruchomić `./mvnw clean verify` (Windows: `.\mvnw.cmd clean verify`). Raporty JUnit znajdują się w `target/surefire-reports` i `target/failsafe-reports`. Weryfikacja testów integracyjnych wymaga dostępu do silnika Dockera.

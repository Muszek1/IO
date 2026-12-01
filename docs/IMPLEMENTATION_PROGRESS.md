# Postęp implementacji Modułu 1 EduEvent

**Stan końcowy: ukończono etapy 1–6.** Wszystkie wymagania WF-01–WF-07 i WNF-01–WNF-02 mają implementację i testy. Do wykonania poza tym zadaniem pozostaje podłączenie docelowej bazy i integracja ze wspólnym monolitem.

Gałąź robocza `Modul1`. Punktem wyjścia był commit `36e4fe3`, dokumentacja projektu i brak kodu backendu. Repozytorium nie zawierało instrukcji `AGENTS.md`. Szczegółowe wymagania znajdują się w lokalnym `docs/MODULE_1_SPEC.md`.

| Etap | Stan | Weryfikacja i historia |
|---|---|---|
| 1. Rozpoznanie | Ukończony | Przejrzano UML modułu, architekturę i opis projektu. Brak bazowego buildu i testów. |
| 2. Model i kontrakty | Ukończony | `c66c3de` — `Add user domain model and module contracts`. Maven verify, 32 testy zaliczone. |
| 3. Persystencja | Ukończony | `230b523` — `Implement PostgreSQL persistence adapters and migration`. Maven verify, 34 testy jednostkowe i 7 integracyjnych zaliczonych na PostgreSQL 17.11. |
| 4. Uwierzytelnianie i konta | Ukończony | `2e34a04` — `Implement authentication and account management`. Powtórne clean verify przy wznowieniu, 56 testów Surefire i 11 integracyjnych zaliczonych. |
| 5. Integracja i REST | Ukończony | `32b5240` — `Expose account REST endpoints and document module interfaces`. Verify, 67 testów Surefire i 16 integracyjnych zaliczonych. Testowano dziewięć operacji REST i zgodność OpenAPI z mapowaniem Spring MVC. |
| 6. Weryfikacja i dokumentacja | Ukończony | `Finalize account verification and operator documentation` (commit wprowadzający skrypt pierwszego administratora). Clean verify, 68 testów Surefire i 18 integracyjnych zaliczonych. |

## Decyzje i ograniczenia

- Java 21, Spring Boot 3.5.16 i Maven Wrapper 3.9.11. Testy integracyjne tworzą własne bazy PostgreSQL w Dockerze. Do uruchomienia aplikacji potrzebne są `DB_URL`, `DB_USERNAME` i `DB_PASSWORD`. Docelowa baza nie została utworzona.
- Własne konto wynika z sesji. Moduł wczytuje aktualną rolę z tabeli użytkowników przy autoryzacji. Sesja ma losowy UUID i czas UTC, domyślnie 24 godziny. Zmiana hasła unieważnia wszystkie sesje właściciela.
- BCrypt z kosztem 12, limit hasła 72 bajty UTF-8. Loginy i e-maile są normalizowane przed zapisem. Ostatnie słowo w konflikcie unikalności mają ograniczenia PostgreSQL.
- Transakcje zmiany hasła i logowania synchronizuje blokada wiersza konta. Testy obejmują wyścig ze starym hasłem i wycofanie zmiany po błędzie zapisu sesji.
- Do uzgodnienia z architektami pozostają nazwy tabel i numeracja migracji we wspólnym schemacie, transport i czas sesji oraz granice dostępu do wewnętrznego katalogu nazw i kontaktów.

## Przerwa w pracy i ustalenia końcowe

- Limit wykorzystania przerwał próbę commita etapu 4 po pomyślnym buildzie. W indeksie znajdowało się osiem plików. Po wznowieniu odczytano dokumentację i oba diffy, sprawdzono historię oraz ponownie wykonano clean verify przed zapisaniem etapu. Git nie miał ustawionego autora, więc commity podpisano jako Codex jednorazową konfiguracją polecenia.
- W etapie 5 test OpenAPI porównał trasy i kody sukcesu z kontrolerami. W teście dokumentacji wyłączono generowanie zbędnego hasła deweloperskiego przez konfigurację wycinka MVC.
- W etapie 6 uzupełniono ponowne sprawdzenie ważności sesji po odczycie roli przy operacjach odczytu. Test regresji odtwarza unieważnienie sesji między dwoma odczytami. Test operatorski wykonał dostarczony skrypt w psql, obejmując błędne dopasowanie i próbę kolejnego nadania. Test z osadzonym Tomcatem pobrał OpenAPI przez lokalny port HTTP i sprawdził odpowiedź 401 dla profilu.
- Ostatnie `.\mvnw.cmd clean verify` na JDK 21.0.2 zakończyło się BUILD SUCCESS. Łącznie 86 testów, 0 niepowodzeń, 0 błędów i 0 pominięć. Raporty JUnit znajdują się w `target/surefire-reports` i `target/failsafe-reports`. Polecenie `git log -1 --diff-filter=A --format="%h %s" -- scripts/grant-first-admin.sql` podaje hash i komunikat końcowego commita.

## Uruchomienie po przejęciu projektu

Wymagania, konfiguracja env, migracja, procedura pierwszego administratora i przykłady klientów są w [README](../README.md). [Sekcje przewodnika integracyjnego](MODULE_1_INTEGRATION_GUIDE.md) wiążą wymagania z kodem i testami oraz opisują otwarte uzgodnienia z architektami. Weryfikacja całego modułu wymaga JDK 21 i działającego Dockera.

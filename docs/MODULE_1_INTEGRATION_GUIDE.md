# EduEvent — integracja Modułu 1

Moduł 1 udostępnia konta, sesje i role użytkowników. Frontend integruje się przez REST, a pozostałe moduły wspólnego monolitu przez interfejsy Java. Instrukcje uruchomienia są w [README projektu](../README.md#uruchomienie-lokalne) i [README frontendu](../frontend/README.md#uruchomienie).

## Instrukcja dla zespołu Modułu 2

Gałąź `Modul1` dostarcza tylko Moduł 1. Gotowy przykład rozwiązania konfliktów jest w lokalnym commicie `62130f4` na gałęzi `codex/io-integration-reference`. Sprawdzono go z kopią `IO/main` na `fc446a7`. Włączenie samodzielnej gałęzi `Modul1` zwykłym scaleniem Git nadal może wymagać rozwiązania konfliktów w plikach wspólnych.

1. **Build i konfiguracja.** Zachowaj jeden `pom.xml`, jedną klasę startową `pl.eduevent.EduEventApplication`, jeden `application.yml` i jeden Compose. W POM Modułu 2 zachowaj Lombok z konfiguracją procesora adnotacji i Springdoc. Dodaj zależności Testcontainers i wykonanie Failsafe z POM Modułu 1. Zepnij konfiguracje portu, datasource i Flyway zgodnie z następną sekcją. Aplikacja musi skanować pakiety obu modułów. Jeżeli pozostały dwa beany `Clock`, oznacz zegar czasu lokalnego wydarzeń jako `@Primary`. Moduł 1 wybiera własny zegar UTC przez `@Qualifier("userSessionClock")`.
2. **Tożsamość w Module 2.** W `event/integration` zastąp `StubCurrentUserProvider` implementacją `CurrentUserProvider`, która pobiera UUID oraz role z uwierzytelnionego żądania. Dostosuj łańcuch Spring Security Modułu 1, by obsługiwał także `/api/events/**` i wyprzedzał ogólny łańcuch IO. Filtr Bearer wywołuje `IAuth.validateSession` i zapisuje zweryfikowany UUID oraz rolę w kontekście. Brak uwierzytelnienia daje pustą tożsamość i brak ról. Usuń fallback do demonstracyjnego organizatora. Zarządzanie wydarzeniami wymaga sesji, a serwis sprawdza aktualną rolę i właściciela zasobu. Odczyt szczegółów opublikowanego wydarzenia może działać dla gościa, zaś szkic pozostaje chroniony.
3. **Frontend.** Zostaw jedną konfigurację Vite, jeden plik wejściowy i jeden `App.jsx`. Przenieś widok wydarzeń do komponentu dostępnego z nawigacji organizatora i administratora. Klient HTTP wydarzeń korzysta z istniejącego stanu sesji kont i wysyła Bearer do `/api/events/**`. W lokalnym środowisku jeden proxy Vite kieruje `/api` do wspólnego backendu. Użyj jednego pliku lock i sprawdź `npm ci`.
4. **Weryfikacja po scaleniu.** Uruchom `mvnw clean verify`, `npm test` i `npm run build`. Sprawdź, czy organizator zapisuje wydarzenie ze swoim UUID, uczestnik nie może zarządzać wydarzeniem, a wyłączenie konta odrzuca jego sesje zarówno w profilu, jak i w panelu wydarzeń.

## 2. REST API

Frontend i klienci HTTP korzystają z [OpenAPI](../src/main/resources/static/openapi/module-1.yaml), dostępnego w uruchomionej aplikacji pod `GET /openapi/module-1.yaml`. Plik zawiera pełne schematy żądań, odpowiedzi i błędów.

| Metoda | Ścieżka | Operacja | Dostęp |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Rejestracja uczestnika | Publiczny |
| POST | `/api/v1/auth/login` | Utworzenie sesji | Publiczny |
| POST | `/api/v1/auth/logout` | Odwołanie bieżącej sesji | Sesja |
| GET | `/api/v1/users/me` | Własny profil, tożsamość i aktualna rola | Sesja |
| PATCH | `/api/v1/users/me` | Edycja danych profilu | Sesja |
| PATCH | `/api/v1/users/me/login` | Zmiana loginu | Sesja |
| PATCH | `/api/v1/users/me/password` | Zmiana hasła | Sesja |
| GET | `/api/v1/admin/users` | Lista kont i ich ról | Sesja i rola `ADMIN` |
| PATCH | `/api/v1/admin/users/{userId}/role` | Zmiana roli konta | Sesja i rola `ADMIN` |

- Logowanie zwraca `sessionId` i `expiresAt`. Żądania chronione wysyłaj z `Authorization: Bearer <sessionId>`. Frontend pobiera `GET /api/v1/users/me` po logowaniu i przy odtwarzaniu sesji. Do lokalnej integracji użyj proxy Vite. Przy osobnych originach ustal politykę CORS.
- Po zmianie hasła wszystkie sesje konta tracą ważność. Gdy zmiana hasła zwróci 401, sprawdź profil z tym samym tokenem. Ważna sesja wskazuje na błędne stare hasło, a 401 z profilu oznacza konieczność ponownego logowania. Po 403 odśwież profil i uprawnienia.
- Role kont to `ADMIN`, `ORGANIZER` i `PARTICIPANT`. Publiczna rejestracja nadaje `PARTICIPANT`. UI korzysta z aktualnej roli odczytanej z serwera, a uprawnienia egzekwuje backend.
- `users.is_active = false` blokuje logowanie i walidację sesji. Wyłączenie konta unieważnia jego sesje. Ponowna aktywacja wymaga nowego logowania.

## Publiczne interfejsy Java

Wstrzykuj przez konstruktor Springa interfejsy z pakietu `pl.eduevent.users.api`. Pakiet zawiera również publiczne DTO, `Role` i wyjątki kontraktowe. Moduły monolitu wywołują te interfejsy bezpośrednio.

| Interfejs | Metody publiczne | Zastosowanie |
|---|---|---|
| [`IAuth`](../src/main/java/pl/eduevent/users/api/IAuth.java) | `register`, `login`, `logout`, `validateSession` | Konta i sesje. `validateSession(UUID sessionId)` zwraca `AuthenticatedUserDto` z UUID konta i aktualną rolą. |
| [`IUserProfile`](../src/main/java/pl/eduevent/users/api/IUserProfile.java) | `getOwnProfile`, `updateProfile`, `changeLogin`, `changePassword`, `getAllUsers`, `changeUserRole` | Własne konto i operacje administratora. Lista kont i zmiana roli wymagają ważnej sesji administratora. |
| `IUserProfile` | `findUserName`, `findUserNames`, `findUserContact` | Dane nazwiskowe i kontaktowe dla zaufanych modułów w monolicie. Brak konta daje pusty `Optional` lub pominięcie w wyniku zbiorczym. |

- Moduły 2 i 3 pobierają nazwę organizatora przez `findUserName`. Moduły 4 i 5 ustalają UUID użytkownika przez `validateSession`. Moduł 6 pobiera nazwiska przez `findUserNames`, a Moduł 7 adres odbiorcy przez `findUserContact`. Moduł 8 korzysta z `getAllUsers` i `changeUserRole`.
- Nieważna sesja daje `InvalidSessionException`, a brak uprawnień do operacji konta `AccessDeniedException`. Wywołujący moduł sam sprawdza prawo użytkownika do własnego wydarzenia, zapisu lub raportu. W rekordach biznesowych przechowuj UUID konta. Dane nazwiskowe i e-mail odbieraj przez kontrakt Java.

## 7. PostgreSQL i ORM

| Stan bazy | Sposób integracji |
|---|---|
| Baza `main` z oryginalnymi migracjami IO V1/V2 | Zachowaj V1/V2 i historię `flyway_schema_history`. We wspólnym backendzie ustaw `spring.flyway.locations=classpath:db/migration,classpath:db/io-integration,classpath:db/account-lifecycle`. Flyway zastosuje V3 i V4. |
| Nowa lub dotychczasowa samodzielna baza Modułu 1 | Domyślna konfiguracja `Modul1` skanuje `db/standalone` i `db/account-lifecycle`. Pusta baza dostanie V1 i V4. Istniejąca baza Modułu 1 z V1 dostanie V4. |
| Baza po ręcznej podmianie `users` lub z `flyway_schema_history_accounts` | Najpierw porównaj rzeczywisty schemat i historię z kopią bazy. Ten wariant wymaga osobnego uzgodnienia migracji. |

[V3](../src/main/resources/db/io-integration/V3__extend_users_with_accounts_and_sessions.sql) dodaje istniejącym kontom login `user-<uuid>`, unikalność znormalizowanego e-maila i tabelę `user_sessions`. Zachowuje UUID oraz klucze obce. PostgreSQL wycofa V3 w razie kolizji e-maili po normalizacji. [V4](../src/main/resources/db/account-lifecycle/V4__revoke_sessions_when_account_is_disabled.sql) unieważnia istniejące sesje wyłączonych kont i dodaje trigger odwołujący sesje w tej samej transakcji co wyłączenie konta. Przed migracją na współdzielonej bazie sprawdź historię Flyway i wykonaj próbę na kopii danych.

Konfiguracja przyjmuje `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER` i `POSTGRES_PASSWORD` albo nadpisania `DB_URL`, `DB_USERNAME` i `DB_PASSWORD`. Szczegóły są w [application.yml](../src/main/resources/application.yml) i [Docker Compose](../docker-compose.yml).

### Pierwszy administrator

Zarejestruj konto operatora, potwierdź jego tożsamość i przekaż jego UUID, login i e-mail jako parametry `account_id`, `account_login` i `account_email` do [skryptu psql](../scripts/grant-first-admin.sql). Uruchom skrypt na właściwej bazie jako operator. Zadziała dla pasującego konta `PARTICIPANT`, gdy baza nie ma administratora. Kolejne nadania ról wykonuje administrator przez REST lub `IUserProfile`.

## 9. Testy i stan implementacji

| Wymagania | Sprawdzony zakres |
|---|---|
| WF-01–WF-04 | Rejestracja, sesja, własny profil, login i hasło |
| WF-05–WF-07 | Lista kont, zmiany ról, kontrola dostępu i publiczne kontrakty Java |
| WNF-01–WNF-02 | Haszowanie BCrypt, walidacja danych i ograniczenia bazy |

Testy Modułu 1 uruchamiaj przez `.\mvnw.cmd clean verify` lub `./mvnw clean verify`. Schemat IO V1/V2 jest dostępny wyłącznie jako fixture testowy. Testy sprawdzają przejście V2 → V4, zachowanie powiązań kont z wydarzeniami, wycofanie V3 przy kolizji e-maili oraz ponowne logowanie po aktywacji konta.

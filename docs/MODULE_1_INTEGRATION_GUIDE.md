# EduEvent — integracja Modułu 1

Moduł 1 udostępnia konta, sesje i role użytkowników. Frontend integruje się przez REST, a pozostałe moduły wspólnego monolitu przez interfejsy Java. Instrukcje uruchomienia są w [README projektu](../README.md#uruchomienie-lokalne) i [README frontendu](../frontend/README.md#uruchomienie).

## Przed scaleniem z main

- Symulacja scalenia zatwierdzonych commitów lokalnej kopii `IO/main` i gałęzi `Modul1` wykazała konflikty m.in. w `pom.xml`, `EduEventApplication.java`, `docker-compose.yml`, `.env.example` oraz plikach wejściowych i konfiguracji frontendu. Uzgodnij jeden build, jeden punkt startowy backendu i jedną konfigurację Compose. Zachowaj istniejące funkcje obu modułów.
- Połącz widoki kont i wydarzeń we wspólnym `frontend/src/App.jsx` oraz uzgodnij routing i konfigurację Vite. Wspólny backend musi zachować reguły Security tras Modułu 1. Moduł 2 nadal korzysta z zastępczego dostawcy tożsamości i wymaga podłączenia rzeczywistej sesji oraz własnych reguł dostępu do wydarzeń.
- Sprawdź wspólny build oraz scenariusze kont i wydarzeń po rozwiązaniu konfliktów. Dotychczasowa weryfikacja obejmuje samodzielny Moduł 1 i zgodność migracji z IO. Przed otwarciem PR zapisz zmiany integracyjne w commicie.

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
| Baza `main` z oryginalnymi migracjami IO V1/V2 | Zachowaj tabele i historię `flyway_schema_history`. Po wdrożeniu wspólnego backendu Flyway zastosuje tylko [V3](../src/main/resources/db/migration/V3__extend_users_with_accounts_and_sessions.sql). |
| Nowa baza | Flyway wykona V1, V2 i V3. Uruchom ją zgodnie z README. |
| Dotychczasowa samodzielna baza Modułu 1 | Ustaw `SPRING_PROFILES_ACTIVE=standalone`, aby użyć pierwotnej migracji kont i sesji. |
| Baza po ręcznej podmianie `users` lub z `flyway_schema_history_accounts` | Najpierw porównaj rzeczywisty schemat i historię z kopią bazy. Ten wariant wymaga osobnego uzgodnienia migracji. |

**Schemat `main` wymaga rozszerzenia przez V3.** Migracja dodaje `users.login`, unikalność znormalizowanego e-maila i tabelę `user_sessions`. Zachowuje UUID kont oraz klucze obce istniejących tabel. Dotychczasowym kontom przypisuje login `user-<uuid>`. Przy kolizji adresów e-mail po normalizacji PostgreSQL wycofa V3. Przed migracją na współdzielonej bazie sprawdź historię Flyway i przećwicz wdrożenie na kopii danych. Znaczenie `users.is_active` nadal wymaga wspólnego ustalenia.

Konfiguracja przyjmuje `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER` i `POSTGRES_PASSWORD` albo nadpisania `DB_URL`, `DB_USERNAME` i `DB_PASSWORD`. Szczegóły są w [application.yml](../src/main/resources/application.yml) i [Docker Compose](../docker-compose.yml).

### Pierwszy administrator

Zarejestruj konto operatora, potwierdź jego tożsamość i przekaż jego UUID, login i e-mail jako parametry `account_id`, `account_login` i `account_email` do [skryptu psql](../scripts/grant-first-admin.sql). Uruchom skrypt na właściwej bazie jako operator. Zadziała dla pasującego konta `PARTICIPANT`, gdy baza nie ma administratora. Kolejne nadania ról wykonuje administrator przez REST lub `IUserProfile`.

## 9. Testy i stan implementacji

| Wymagania | Sprawdzony zakres |
|---|---|
| WF-01–WF-04 | Rejestracja, sesja, własny profil, login i hasło |
| WF-05–WF-07 | Lista kont, zmiany ról, kontrola dostępu i publiczne kontrakty Java |
| WNF-01–WNF-02 | Haszowanie BCrypt, walidacja danych i ograniczenia bazy |

Ostatnia weryfikacja Modułu 1 zaliczyła 90 testów backendu. Testy na izolowanym PostgreSQL objęły V2 → V3 z zachowaniem powiązania wydarzenia z organizatorem, wycofanie V3 przy kolizji e-maili i profil `standalone`. Odrębny test Compose potwierdził rejestrację, logowanie i pobranie własnego profilu. Po scaleniu uruchom ponownie `.\mvnw.cmd clean verify` lub `./mvnw clean verify` oraz testy wspólnego frontendu.

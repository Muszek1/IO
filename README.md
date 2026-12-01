# EduEvent · Moduł 1

Backend zarządzania kontami i sesjami w modularnym monolicie EduEvent. Pakiet `pl.eduevent.users.api` jest punktem wejścia dla zespołów implementujących moduły 2–8.

Kontrakty REST i Java, przykłady React oraz wskazówki dla modułów 2–8 opisuje [przewodnik integracyjny Modułu 1](docs/MODULE_1_INTEGRATION_GUIDE.md).

## Uruchomienie lokalne

Potrzebujesz JDK 21 (`JAVA_HOME`), Maven Wrapper z repozytorium i dostępnej bazy PostgreSQL. Pierwsze uruchomienie wrappera pobiera Maven 3.9.11 i zależności z Maven Central. Testy integracyjne korzystają z Dockera i obrazu `postgres:17`.

| Zmienna | Znaczenie |
|---|---|
| `DB_URL` | Wymagany JDBC URL dostępnej bazy, np. `jdbc:postgresql://127.0.0.1:55432/eduevent` |
| `DB_USERNAME`, `DB_PASSWORD` | Wymagane dane logowania do PostgreSQL |
| `SESSION_TTL` | Czas ważności sesji w formacie ISO 8601, domyślnie `PT24H` |

Jeśli masz już bazę deweloperską, ustaw powyższe zmienne dla tej bazy. Aby przygotować osobną, lokalną bazę w Dockerze, wykonaj poniższe polecenia w PowerShell. Wybrane hasło dotyczy tylko lokalnego kontenera.

```powershell
$dbCredential = Get-Credential -UserName 'eduevent_dev' -Message 'Wybierz hasło do nowej lokalnej bazy'
$env:POSTGRES_DB = 'eduevent'
$env:POSTGRES_USER = $dbCredential.UserName
$env:POSTGRES_PASSWORD = $dbCredential.GetNetworkCredential().Password
docker run --name eduevent-pg-dev -d -p 127.0.0.1:55432:5432 -e POSTGRES_DB -e POSTGRES_USER -e POSTGRES_PASSWORD postgres:17
docker exec eduevent-pg-dev pg_isready -U $env:POSTGRES_USER -d $env:POSTGRES_DB
$env:DB_URL = 'jdbc:postgresql://127.0.0.1:55432/eduevent'
$env:DB_USERNAME = $env:POSTGRES_USER
$env:DB_PASSWORD = $env:POSTGRES_PASSWORD
```

Po uzyskaniu `accepting connections` uruchom `.\mvnw.cmd spring-boot:run` (Linux/macOS: `./mvnw spring-boot:run`). Domyślny port HTTP to 8080. Przy kolejnym uruchomieniu zatrzymanego kontenera wystarczy `docker start eduevent-pg-dev` i ustawienie zmiennych aplikacji w bieżącej powłoce.

Przy starcie Flyway uruchamia [migrację V1](src/main/resources/db/migration/V1__create_users_and_sessions.sql). Konto bazy używane do pierwszego uruchomienia musi móc utworzyć tabele w docelowym schemacie. Hibernate sprawdza ich zgodność z encjami w trybie `ddl-auto=validate`. Przed włączeniem modułu do wspólnej bazy trzeba uzgodnić numer migracji i nazwy tabel.

## Testowanie i pakowanie

| Polecenie (Windows) | Wynik |
|---|---|
| `.\mvnw.cmd test` | Testy domeny, serwisów, parsera Bearer, DTO i zgodności OpenAPI. Działają bez bazy i Dockera. |
| `.\mvnw.cmd clean verify` | Pełna kompilacja, testy, plik JAR i integracja z PostgreSQL, psql i HTTP. Wymaga działającego Dockera. |
| `java -jar target/eduevent-0.1.0-SNAPSHOT.jar` | Start zbudowanej aplikacji z konfiguracją `DB_*`. |

Na Linux/macOS użyj `./mvnw`. Testcontainers wybiera lokalny port i podstawia dane własnej bazy. Szczegóły wyników są w `target/surefire-reports` i `target/failsafe-reports`. Wyniki etapów i commity zapisano w [dzienniku postępu](docs/IMPLEMENTATION_PROGRESS.md), a wymagania, decyzje względem UML oraz ograniczenia w [notatkach implementacyjnych](module1-implementation-notes.md).

## Pierwszy administrator

1. Zarejestruj konto przeznaczone dla operatora przez `POST /api/v1/auth/register`. Nowe konto otrzyma rolę `PARTICIPANT`.
2. Potwierdź właściciela konta oraz jego UUID, login i e-mail. Użyj kanonicznych wartości z odpowiedzi. Samo podanie adresu przy rejestracji nie potwierdza własności skrzynki.
3. Operator bazy uruchamia z katalogu repozytorium [skrypt psql](scripts/grant-first-admin.sql). Przykład dla lokalnej bazy z poprzedniej sekcji wymaga klienta `psql` na PATH. Ustaw parametry środowiska klienta odpowiednio do własnej bazy.

```powershell
$accountId = Read-Host 'Potwierdzony UUID konta'
$accountLogin = Read-Host 'Potwierdzony login'
$accountEmail = Read-Host 'Potwierdzony e-mail'
psql -X -h 127.0.0.1 -p 55432 -U $env:DB_USERNAME -d eduevent -v "account_id=$accountId" -v "account_login=$accountLogin" -v "account_email=$accountEmail" -f scripts/grant-first-admin.sql
```

Skrypt nadaje rolę w jednej transakcji po dopasowaniu wszystkich trzech wartości do uczestnika i sprawdzeniu, że w bazie nie ma administratora. Przy braku dopasowania `psql` kończy się błędem i wycofuje transakcję. Kolejne nadania ról wykonuje zalogowany administrator przez REST lub `IUserProfile`.

## REST

Dokument [OpenAPI](src/main/resources/static/openapi/module-1.yaml) jest dostępny również pod `GET /openapi/module-1.yaml` w uruchomionej aplikacji. Zawiera schematy JSON, wymagane pola, statusy i przykłady żądań. Ścieżki w tabeli są względne wobec `/api/v1`.

| Metoda i ścieżka | Dostęp | Wynik |
|---|---|---|
| POST `/auth/register` | Publiczny | 201, profil nowego uczestnika |
| POST `/auth/login` | Publiczny | 200, `sessionId` i `expiresAt` |
| POST `/auth/logout` | Ważna sesja | 204, unieważnienie tej sesji |
| GET `/users/me` | Ważna sesja | 200, własny profil |
| PATCH `/users/me` | Ważna sesja | 204, zapis kompletu pól `firstName`, `lastName`, `email` |
| PATCH `/users/me/login` | Ważna sesja | 204, zapis `newLogin` |
| PATCH `/users/me/password` | Ważna sesja | 204, zmiana hasła i unieważnienie wszystkich sesji właściciela |
| GET `/admin/users` | ADMIN | 200, lista kont |
| PATCH `/admin/users/{userId}/role` | ADMIN | 204, nadanie roli |

Klient pobiera UUID sesji z odpowiedzi na logowanie i przekazuje go w nagłówku `Authorization: Bearer <sessionId>`. Rejestracja i logowanie to dwa osobne żądania. Przykład PowerShell dla istniejącego konta w lokalnej instancji:

```powershell
$api = 'http://localhost:8080/api/v1'
$credential = Get-Credential -Message 'Dane konta EduEvent'
$body = @{ login = $credential.UserName; password = $credential.GetNetworkCredential().Password } | ConvertTo-Json
$session = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body $body
$headers = @{ Authorization = "Bearer $($session.sessionId)" }
Invoke-RestMethod -Method Get -Uri "$api/users/me" -Headers $headers
Invoke-RestMethod -Method Post -Uri "$api/auth/logout" -Headers $headers
```

W odpowiedziach błędów pole `status` rozróżnia niepoprawne dane (400), brak uwierzytelnienia (401), brak uprawnień (403), brak konta docelowego przy operacji administratora (404) i konflikt loginu lub e-maila (409).

## Integracja w Javie

Umieść komponenty w zasięgu skanowania aplikacji `pl.eduevent`. Spring wstrzykuje publiczne interfejsy przez konstruktor. Poniższy przykład pokazuje uprawnienie do odczytu własnego profilu oraz odczyt listy kont administratora.

```java
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Component;
import pl.eduevent.users.api.AdminUserDto;
import pl.eduevent.users.api.AuthenticatedUserDto;
import pl.eduevent.users.api.IAuth;
import pl.eduevent.users.api.IUserProfile;
import pl.eduevent.users.api.UserProfileDto;

@Component
class AccountQueries {
    private final IAuth auth;
    private final IUserProfile profiles;

    AccountQueries(IAuth auth, IUserProfile profiles) {
        this.auth = auth;
        this.profiles = profiles;
    }

    AuthenticatedUserDto identity(UUID sessionId) {
        return auth.validateSession(sessionId);
    }

    UserProfileDto ownProfile(UUID sessionId) {
        return profiles.getOwnProfile(sessionId);
    }

    List<AdminUserDto> accounts(UUID adminSessionId) {
        return profiles.getAllUsers(adminSessionId);
    }
}
```

Wynikiem `validateSession` jest UUID konta i jego aktualna rola. Moduł wywołujący sprawdza następnie prawo tej osoby do konkretnego wydarzenia, zapisu lub raportu. UUID sesji jest poświadczeniem.

| Odbiorcy | Wywołanie Java | Wynik |
|---|---|---|
| 2 i 3 | `profiles.findUserName(organizerId)` | Opcjonalne ID, imię i nazwisko organizatora |
| 4 i 5 | `auth.validateSession(sessionId).id()` | ID zalogowanej osoby |
| 6 | `profiles.findUserNames(participantIds)` | ID, imiona i nazwiska wybranych istniejących kont, bez powtórzeń i gwarancji kolejności |
| 7 | `profiles.findUserContact(recipientId)` | Opcjonalne ID i e-mail odbiorcy |
| 8 | `profiles.getAllUsers(adminSessionId)` | Lista kont i ról dostępna dla administratora |

Odczyty nazw i kontaktów są przeznaczone dla zaufanych komponentów tego samego procesu. Zakres listy uczestników albo zbiór odbiorców ustala wywołujący moduł. Brak konta daje `Optional.empty()`, a odczyt zbiorczy pomija nieznane ID. Metody administracyjne i operacje własnego profilu zawsze wymagają sesji.

Kod wywołujący może obsłużyć `InvalidSessionException` żądaniem ponownego logowania, a `AccessDeniedException` odmową dostępu. `InvalidCredentialsException` oznacza błędne dane logowania lub błędne bieżące hasło. `InvalidInputException` oznacza błąd danych wejściowych, `AccountConflictException` konflikt loginu lub e-maila, a `UserNotFoundException` brak docelowego konta przy zmianie roli przez administratora. Wszystkie te typy znajdują się w `pl.eduevent.users.api`.

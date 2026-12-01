# EduEvent · Moduł 1

Backend zarządzania kontami i sesjami w modularnym monolicie EduEvent. Pakiet `pl.eduevent.users.api` jest punktem wejścia dla zespołów implementujących moduły 2–8.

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

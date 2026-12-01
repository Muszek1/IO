# EduEvent — przewodnik integracyjny Modułu 1

## Spis treści

1. [Zakres i architektura](#1-zakres-i-architektura)
2. [REST API](#2-rest-api)
3. [Integracja frontendu React](#3-integracja-frontendu-react)
4. [Publiczne kontrakty Java](#4-publiczne-kontrakty-java)
5. [Integracja modułów 2–8](#5-integracja-modułów-28)
6. [Sesje i bezpieczeństwo](#6-sesje-i-bezpieczeństwo)
7. [PostgreSQL i ORM](#7-postgresql-i-orm)
8. [Uruchomienie i konfiguracja](#8-uruchomienie-i-konfiguracja)
9. [Testy i stan implementacji](#9-testy-i-stan-implementacji)
10. [Otwarte kwestie integracyjne](#10-otwarte-kwestie-integracyjne)
11. [Przekazanie kolejnemu agentowi AI](#11-przekazanie-kolejnemu-agentowi-ai)

## 1. Zakres i architektura

Moduł 1 zarządza kontami, sesjami, własnym profilem i globalnymi rolami. Udostępnia też minimalne dane kont na potrzeby pozostałych modułów. Przewodnik jest główną dokumentacją powykonawczą backendu na gałęzi `Modul1`, którego implementację ukończono w commicie `6719efb`. Podłączenie docelowej bazy i dołączenie pozostałych modułów są pracami integracyjnymi.

| Obszar | Wersje użyte w projekcie |
|---|---|
| Kompilacja | Java 21 (weryfikacja na JDK 21.0.2), Maven 3.9.11, Maven Wrapper 3.3.4 |
| HTTP i bezpieczeństwo | Spring Boot 3.5.16, Spring MVC 6.2.19, Tomcat 10.1.55, Spring Security 6.5.11, Jackson Databind 2.21.4, OpenAPI 3.1.0 |
| Persystencja | Spring Data JPA 3.5.13, Hibernate ORM 6.6.53.Final, Flyway 11.7.2, PostgreSQL JDBC 42.7.11, HikariCP 6.3.3 |
| Weryfikacja | JUnit Jupiter 5.12.2, Mockito 5.17.0, Maven Surefire i Failsafe 3.5.6, Testcontainers 1.21.4, PostgreSQL 17.11 w obrazie `postgres:17` podczas ostatniego uruchomienia |

W modularnym monolicie React lub inny klient zewnętrzny komunikuje się przez HTTP. Współpracujące moduły w tej samej JVM wstrzykują `IAuth` i `IUserProfile`. Klasa `pl.eduevent.EduEventApplication` uruchamia aplikację, a skanowanie Spring obejmuje pakiety potomne `pl.eduevent`.

| Pakiet pod `pl.eduevent.users` | Odpowiedzialność |
|---|---|
| `api` | Publiczne interfejsy, DTO, `Role` i wyjątki dla innych modułów |
| `application` | `AuthService` implementuje `IAuth` i zarządza sesjami. `UserService` implementuje `IUserProfile` i egzekwuje dostęp do profilu oraz operacji administratora. Oba wyznaczają granice transakcji. |
| `domain` | `User` przechowuje stan konta i jego reguły zmian. `Session` sprawdza ważność i przechowuje stan sesji. `UserValidation` normalizuje i waliduje dane. `PasswordHasher` opakowuje haszowanie i weryfikację hasła. |
| `port` | Wewnętrzne `UserRepository` i `SessionRepository` |
| `infrastructure.persistence` | Encje i repozytoria JPA, adaptery oraz `PersistenceMapper` |
| `infrastructure.security` | `AccountSecurityConfiguration` dostarcza zegar UTC i hasher |
| `web` | `AuthController`, `ProfileController` i `AdminController` obsługują HTTP. `AccountHttpSecurity` ogranicza reguły do tras modułu, `BearerSessionFilter` waliduje nagłówek i sesję, a `SessionPrincipal` reprezentuje konto oraz sesję na potrzeby żądania. `AccountJsonConfiguration` konfiguruje ścisłą deserializację DTO modułu, a `AccountProblems` mapuje błędy na `ProblemDetail`. |

### Decyzje względem UML

- Sekwencja administracyjna ze slajdu 11 używa sesji wewnątrz operacji. Kontrakty chronione przyjmują jawny `sessionId`. Własny profil wynika z sesji, a parametr `userId` przy zmianie roli wskazuje konto docelowe.
- Gość ze slajdu 4 jest aktorem niezalogowanym. Enum konta ma trzy wartości z diagramu klas. Domena udostępnia `User.changeRole`, a autoryzację, w tym ponowne przypisanie tej samej roli, obsługuje serwis.
- Publiczne kontrakty używają DTO, a modele domenowe pozostają wewnętrzne. Porty repozytoriów zwracają `Optional` dla pojedynczych odczytów, a niepowodzenia operacji sygnalizują typowane wyjątki. Diagramowy `IPersistence` realizują `UserRepository`, `SessionRepository` i ich adaptery.
- Czas sesji to `Instant` zgodny z UTC. Slajdy modułu 6 i 14 oraz slajdy architektury 26 i 28 doprecyzowują granice integracji. Lista obecności korzysta z nazwisk wybranych kont. Kalendarz pobiera tożsamość z Modułu 1, a dane wydarzeń z modułów odpowiedzialnych za wydarzenia i zapisy.

Materiały uzupełniające obejmują [README](../README.md), [dziennik postępu](IMPLEMENTATION_PROGRESS.md) i [kontrakt HTTP OpenAPI](../src/main/resources/static/openapi/module-1.yaml). Lokalne materiały wejściowe w `docs/` to `MODULE_1_SPEC.md`, `CODEX_PROMPT.md` oraz `IO_lab_2026-2027_Projekt-EduEvent.md`.

## 2. REST API

Adres lokalny to `http://localhost:8080`. Ścieżki poniżej zawierają pełny prefiks `/api/v1`. Żadna operacja nie przyjmuje parametrów query. Jedyny parametr ścieżki to `userId` przy zmianie roli. Żądanie z JSON wymaga `Content-Type: application/json`. Dla operacji chronionej ustaw dokładnie jeden nagłówek `Authorization: Bearer <sessionId>`. Cookie nie jest poświadczeniem. W żądaniach z treścią wszystkie pokazane pola są wymagane, mają typ JSON string i przyjmują wartości inne niż `null`. Parser odrzuca m.in. obce pola, brakujące i puste w sensie `null` pola, wartości liczbowe w miejscu łańcuchów lub roli oraz dodatkowy dokument JSON za właściwą treścią.

| Metoda i ścieżka | Dostęp | Sukces | Błędy kontraktowe |
|---|---|---|---|
| `POST /api/v1/auth/register` | Publiczny | 201, profil | 400, 409 |
| `POST /api/v1/auth/login` | Publiczny | 200, sesja | 400, 401 |
| `POST /api/v1/auth/logout` | Ważna sesja | 204 | 401 |
| `GET /api/v1/users/me` | Ważna sesja | 200, profil | 401 |
| `PATCH /api/v1/users/me` | Ważna sesja | 204 | 400, 401, 409 |
| `PATCH /api/v1/users/me/login` | Ważna sesja | 204 | 400, 401, 409 |
| `PATCH /api/v1/users/me/password` | Ważna sesja | 204 | 400, 401 |
| `GET /api/v1/admin/users` | Ważna sesja i ADMIN | 200, tablica kont | 401, 403 |
| `PATCH /api/v1/admin/users/{userId}/role` | Ważna sesja i ADMIN | 204 | 400, 401, 403, 404 |

### Reguły pól i odpowiedzi

| Pole | Reguła |
|---|---|
| `login`, `newLogin` | Po Java `String.strip()` 3–64 znaków z `[A-Za-z0-9._-]`. Kanoniczna postać używa małych liter z `Locale.ROOT`. |
| `email` | Po `strip()` adres ASCII do 254 znaków. Część lokalna do 64 znaków z segmentami rozdzielanymi pojedynczymi kropkami. Domena ma co najmniej dwa człony DNS do 63 znaków, bez myślników na krańcach. Cały adres jest zapisywany małymi literami. |
| `firstName`, `lastName` | Po `strip()` 1–100 punktów kodowych Unicode i co najmniej jeden znak spoza znaków odstępu. Znaki sterujące ISO i niesparowane surogaty są niedozwolone. |
| Nowe `password`, `newPassword` | Co najmniej 15 punktów kodowych i najwyżej 72 bajty UTF-8. Spacje i wielkość liter mają znaczenie. NUL i niesparowane surogaty są odrzucane. |
| Hasło do logowania, `oldPassword` | Oryginalny łańcuch. Weryfikacja odrzuca pustą wartość, NUL, niesparowane surogaty i ponad 72 bajty UTF-8. Minimum 15 punktów kodowych dotyczy ustawiania hasła. |
| `role` | Dokładnie `ADMIN`, `ORGANIZER` albo `PARTICIPANT`. Przesyłaj tekst enum, z zachowaniem wielkości liter. |
| `id`, `userId`, `sessionId` | UUID jako łańcuch w formacie 8-4-4-4-12. W ścieżce i nagłówku akceptowana jest wielka i mała litera cyfr szesnastkowych. UUID sesji jest poufny. |
| `expiresAt` | Łańcuch ISO 8601 reprezentujący moment UTC. |

Profil i wpis administracyjny mają taki sam kształt JSON. Każde z sześciu pól jest obecne i ma typ string. Rola w profilu należy do konta, a `id` oznacza konto. Odpowiedź 204 ma puste body.

```json
{"id":"53b28be2-07c2-481a-9c89-0ba9e6972bf9","login":"anna.nowak","firstName":"Anna","lastName":"Nowak","email":"anna.nowak@example.org","role":"PARTICIPANT"}
```

Błędy modułu mają typ `application/problem+json`. Klient opiera sterowanie na statusie HTTP. W odpowiedzi występują `type` (URI, domyślnie `about:blank`), `title` (tekst), `status` (liczba) i `detail` (tekst). `instance` to opcjonalna ścieżka dodawana przez MVC. Odpowiedzi 401 zawierają `WWW-Authenticate: Bearer`. Przykład odrzucenia sesji w filtrze:

```json
{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Wymagane są prawidłowe dane uwierzytelniające."}
```

Warto rozróżnić błędy kontraktowe od odpowiedzi infrastrukturalnych. Błędny typ treści dla operacji JSON może dać 415, a nieobsługiwane ścieżki lub metody mogą dać 404 lub 405, zależnie od dopasowania zabezpieczeń. Przy błędach frameworka, proxy i 5xx klient powinien tolerować inną strukturę lub brak JSON. Tekst `detail` jest komunikatem dla użytkownika, a jego treść nie jest identyfikatorem błędu.

### Rejestracja i logowanie

**`POST /api/v1/auth/register`** przyjmuje komplet podanych pól i zwraca 201 z profilem jak wyżej. Serwer nadaje `PARTICIPANT`. Sesja powstaje przy osobnym logowaniu. Status 400 oznacza błędny JSON lub walidację, a 409 zajęty login albo e-mail po normalizacji.

```json
{"login":"Anna.Nowak","password":"<chosen-password>","firstName":"Anna","lastName":"Nowak","email":"Anna.Nowak@example.org"}
```

**`POST /api/v1/auth/login`** przyjmuje login i hasło. Status 200 zwraca obowiązkowe pola `sessionId` i `expiresAt`. Udane logowanie tworzy odrębną sesję. Brak lub zły typ pola daje 400. Nieprawidłowy login lub hasło, w tym brak konta, daje ten sam 401. Poświadczenia w przykładach są symboliczne i wymagają podstawienia wartości.

```json
{"login":"anna.nowak","password":"<chosen-password>"}
```

```json
{"sessionId":"<session-uuid>","expiresAt":"2027-01-21T12:00:00Z"}
```

### Wylogowanie i sprawdzanie tożsamości

- **`POST /api/v1/auth/logout`** przyjmuje nagłówek Bearer i nie ma body. Status 204 potwierdza unieważnienie tej sesji. Nieważna sesja, także przy powtórnym wylogowaniu, daje 401. Pozostałe sesje konta zachowują ważność.
- **`GET /api/v1/users/me`** przyjmuje nagłówek Bearer i nie ma body. Status 200 zwraca profil w formacie podanym wyżej, z aktualną rolą. To jest operacja weryfikacji sesji i tożsamości dla klienta HTTP. Brak ważnej sesji daje 401. Odpowiedź nie zawiera nowego tokena ani czasu wygaśnięcia.

### Zmiany własnego konta

Wszystkie trzy operacje wymagają Bearer. Serwer identyfikuje właściciela z sesji i potwierdza powodzenie pustym 204. Każda może zwrócić 401 przy braku ważnej sesji.

**`PATCH /api/v1/users/me`** zastępuje wartości wszystkich trzech pól profilu. Aby zmienić tylko jedno, klient przesyła bieżące wartości pozostałych. Status 400 oznacza błąd danych lub kształtu JSON, a 409 e-mail innego konta. Zachowanie własnego adresu jest dopuszczalne.

```json
{"firstName":"Anna","lastName":"Kowalska","email":"anna.kowalska@example.org"}
```

**`PATCH /api/v1/users/me/login`** zmienia login używany w kolejnych logowaniach. Bieżące sesje zachowują ważność. Status 400 oznacza niepoprawne dane, a 409 login innego konta. Można przesłać dotychczasowy login.

```json
{"newLogin":"anna.kowalska"}
```

**`PATCH /api/v1/users/me/password`** sprawdza stare hasło i zapisuje nowe. Status 400 oznacza niepoprawny JSON lub nowe hasło naruszające reguły. Status 401 może również oznaczać błędne stare hasło. Gdy weryfikacja starego hasła kończy się błędem, sesje pozostają ważne. Po 204 wszystkie sesje tego konta są unieważnione i trzeba zalogować się ponownie.

```json
{"oldPassword":"<current-password>","newPassword":"<replacement-password>"}
```

### Administracja

**`GET /api/v1/admin/users`** przyjmuje Bearer administratora. Bez body i bez parametrów paginacji. Status 200 zwraca tablicę wszystkich kont, bez gwarancji kolejności. Brak ważnej sesji daje 401, a inna rola 403.

```json
[{"id":"53b28be2-07c2-481a-9c89-0ba9e6972bf9","login":"anna.nowak","firstName":"Anna","lastName":"Nowak","email":"anna.nowak@example.org","role":"PARTICIPANT"}]
```

**`PATCH /api/v1/admin/users/{userId}/role`** przyjmuje Bearer administratora oraz UUID konta docelowego, np. `/api/v1/admin/users/53b28be2-07c2-481a-9c89-0ba9e6972bf9/role`. Status 204 potwierdza zmianę, również przy ponownym nadaniu tej samej roli. 400 oznacza błędny UUID lub dane JSON, 401 nieważną sesję, 403 brak roli ADMIN, a 404 brak konta docelowego po autoryzacji. Aktualna rola jest widoczna przy następnej walidacji istniejącej sesji.

```json
{"role":"ORGANIZER"}
```

Pobieranie danych nazwiskowych i kontaktowych wskazanego użytkownika jest kontraktem Java dla zaufanych modułów. Frontend otrzymuje dane dotyczące innych użytkowników w odpowiedzi właściwego modułu, który egzekwuje uprawnienia do zasobu.

## 3. Integracja frontendu React

1. Ustaw bazę API na `/api/v1` dla tego samego origin. Lokalnie proxy serwera React może kierować ten prefiks do `http://localhost:8080`. Adres bazy w konfiguracji klienta jest publiczny.
2. Wyślij rejestrację, pokaż wynik i przejdź do logowania. Po logowaniu zachowaj `sessionId` jako poświadczenie i pobierz `GET /users/me`, aby ustalić własne ID oraz rolę. `expiresAt` służy do planowania komunikatu i czyszczenia stanu. Serwer rozstrzyga ważność.
3. Przekazuj token wyłącznie w nagłówku Bearer. Domyślna rekomendacja dla przyszłego frontendu to przechowywanie tokena w pamięci. Po pełnym odświeżeniu taka aplikacja prosi o ponowne logowanie. Jeśli uzgodniono odtwarzanie po odświeżeniu w tej samej karcie, zapisuj token i `expiresAt` w `sessionStorage`, po starcie ustaw stan sprawdzania i odtwórz użytkownika wyłącznie na podstawie pozytywnej odpowiedzi `GET /users/me`. `sessionStorage` jest dostępne dla skryptów tej samej strony i nie chroni przed XSS. Unikaj trwałego zapisu w `localStorage`, adresów URL, logów i telemetrii z tokenami. Backend obsługuje nagłówek Bearer, więc cookie HttpOnly wymaga osobnego uzgodnienia architektury.
4. Pokazuj widoki prywatne po zweryfikowaniu profilu, a widoki administracyjne tylko dla `role === "ADMIN"`. Routowanie i ukrywanie przycisków służą interfejsowi, a decyzje o dostępie podejmuje backend. Odśwież profil po powrocie do karty lub przed wejściem do widoku zależnego od roli. Po zmianie własnej roli odśwież profil od razu. Po 403 ponownie pobierz profil, zaktualizuj widoki i zachowaj ważną sesję.
5. Przy 401 z chronionej operacji profilowej lub administracyjnej poproś o ponowne logowanie i usuń odrzuconą sesję. Wyjątkiem jest `PATCH /users/me/password`. W tym przypadku sprawdź `GET /users/me` z dotychczasowym tokenem. 200 wskazuje ważną sesję i pozwala zgłosić błąd starego hasła, a 401 wymaga wyczyszczenia sesji. Przy błędzie sieci podczas sprawdzania pokaż stan nieustalony. Po 204 ze zmiany hasła wyczyść stan i przejdź do logowania.
6. Przy wylogowaniu wyślij `POST /auth/logout` z bieżącym tokenem. Po 204 lub 401 usuń token i profil. Błąd sieci oznacza brak potwierdzenia unieważnienia, więc pokaż opcję ponowienia. Samo wyczyszczenie stanu klienta nie odwołuje sesji na serwerze.
7. Pokaż błąd formularza przy 400, konflikt przy 409, brak docelowego konta przy 404 i ogólny błąd przy problemach sieciowych lub 5xx. Status 401 przy samym logowaniu oznacza błąd danych logowania.

Obecna konfiguracja HTTP modułu nie ustawia polityki CORS dla odrębnego origin. Dla wdrożenia rozdzielonego właściciel konfiguracji musi dopuścić konkretne originy, metody `GET`, `POST`, `PATCH`, nagłówki `Authorization` i `Content-Type` oraz obsłużyć preflight `OPTIONS` przed żądaniem chronionym. Konfiguracja klienta używa `credentials: "omit"`. CSRF jest wyłączone w łańcuchu Modułu 1 dla transportu z jawnym Bearer bez uwierzytelniania cookie.

Rekomendowana struktura React to `AuthProvider` z `signIn`, `signOut`, `refreshProfile` i trzema stanami `checking`, `anonymous`, `authenticated`. Transport Fetch obsługuje statusy, a provider decyduje o zmianie stanu sesji. Poniższe przykłady są częścią dokumentacji przyszłego klienta.

```ts
type Uuid = string;
type Role = "ADMIN" | "ORGANIZER" | "PARTICIPANT";
type UpdateProfileRequest = { firstName: string; lastName: string; email: string };
type UserProfileDto = UpdateProfileRequest & { id: Uuid; login: string; role: Role };
type AdminUserDto = UserProfileDto;
type SessionDto = { sessionId: Uuid; expiresAt: string };
type RegisterRequest = UpdateProfileRequest & { login: string; password: string };
type LoginRequest = { login: string; password: string };
type ChangeLoginRequest = { newLogin: string };
type ChangePasswordRequest = { oldPassword: string; newPassword: string };
type ChangeRoleRequest = { role: Role };
type Problem = {
  type?: string; title?: string; status: number; detail?: string; instance?: string;
};

const apiBase = "/api/v1";

class ApiError extends Error {
  constructor(readonly status: number, readonly problem?: Problem) {
    super(problem?.detail ?? `HTTP ${status}`);
  }
}

async function request<T>(
  path: string, method: "GET" | "POST" | "PATCH", body?: object, sessionId?: Uuid
): Promise<T> {
  const headers = new Headers({ Accept: "application/json, application/problem+json" });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (sessionId !== undefined) headers.set("Authorization", `Bearer ${sessionId}`);
  const response = await fetch(apiBase + path, {
    method, headers, credentials: "omit", cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => undefined) as Problem | undefined;
    throw new ApiError(response.status, problem);
  }
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}

const accounts = {
  register: (body: RegisterRequest) => request<UserProfileDto>("/auth/register", "POST", body),
  login: (body: LoginRequest) => request<SessionDto>("/auth/login", "POST", body),
  logout: (sessionId: Uuid) => request<void>("/auth/logout", "POST", undefined, sessionId),
  profile: (sessionId: Uuid) => request<UserProfileDto>("/users/me", "GET", undefined, sessionId),
  updateProfile: (sessionId: Uuid, body: UpdateProfileRequest) =>
    request<void>("/users/me", "PATCH", body, sessionId),
  changeLogin: (sessionId: Uuid, body: ChangeLoginRequest) =>
    request<void>("/users/me/login", "PATCH", body, sessionId),
  changePassword: (sessionId: Uuid, body: ChangePasswordRequest) =>
    request<void>("/users/me/password", "PATCH", body, sessionId),
  list: (sessionId: Uuid) => request<AdminUserDto[]>("/admin/users", "GET", undefined, sessionId),
  changeRole: (sessionId: Uuid, userId: Uuid, role: Role) =>
    request<void>(`/admin/users/${encodeURIComponent(userId)}/role`, "PATCH", { role }, sessionId)
};

async function signIn(login: string, password: string) {
  const session = await accounts.login({ login, password });
  const profile = await accounts.profile(session.sessionId);
  return { session, profile };
}
```

## 4. Publiczne kontrakty Java

Pełne nazwy to `pl.eduevent.users.api.IAuth` i `pl.eduevent.users.api.IUserProfile`. Poniższe definicje odpowiadają dwóm osobnym plikom źródłowym. Typy UUID, Optional, Collection i List pochodzą z JDK.

```java
package pl.eduevent.users.api;

import java.util.UUID;

public interface IAuth {
    UserProfileDto register(RegisterRequest request);
    SessionDto login(String login, String password);
    void logout(UUID sessionId);
    AuthenticatedUserDto validateSession(UUID sessionId);
}
```

```java
package pl.eduevent.users.api;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IUserProfile {
    UserProfileDto getOwnProfile(UUID sessionId);
    void updateProfile(UUID sessionId, UpdateProfileRequest request);
    void changeLogin(UUID sessionId, String newLogin);
    void changePassword(UUID sessionId, String oldPassword, String newPassword);
    void changeUserRole(UUID sessionId, UUID userId, Role role);
    List<AdminUserDto> getAllUsers(UUID sessionId);
    Optional<UserNameDto> findUserName(UUID userId);
    List<UserNameDto> findUserNames(Collection<UUID> userIds);
    Optional<UserContactDto> findUserContact(UUID userId);
}
```

W tabelach `sid` to token sesji, `id` to UUID konta, a `ids` to identyfikatory kont wybrane przez moduł. Każda metoda przyjmująca `sessionId` odrzuca brakującą, wygasłą lub unieważnioną sesję oraz sesję bez właściciela przez `InvalidSessionException`. Katalog nazw i kontaktów działa w zaufanej JVM bez sesji wywołującego. Tabele opisują wyjątki kontraktowe, do których mogą dołączyć błędy infrastruktury.

| Metoda `IAuth` | Warunki, wynik i wyjątki | Przykład |
|---|---|---|
| `register` | Publiczna. Przyjmuje dane nowego konta, zwraca profil utworzonego uczestnika. `InvalidInputException` przy niepoprawnych danych i `AccountConflictException` przy kolizji. | `auth.register(new RegisterRequest(login, password, firstName, lastName, email))` |
| `login` | Publiczna. Login jest normalizowany, hasło przekazywane w oryginalnym brzmieniu. Zwraca poświadczenie i termin wygaśnięcia. Brak konta lub złe dane dają `InvalidCredentialsException`. | `auth.login(login, password)` |
| `logout` | Wymaga sesji. Odwołuje przedstawiony token i zwraca `void`. | `auth.logout(sid)` |
| `validateSession` | Wymaga sesji. Zwraca UUID właściciela i aktualną rolę konta. | `auth.validateSession(sid).id()` |

| Metoda `IUserProfile` | Warunki, wynik i wyjątki | Przykład |
|---|---|---|
| `getOwnProfile` | Wymaga sesji dowolnej roli. Zwraca profil właściciela. | `profiles.getOwnProfile(sid)` |
| `updateProfile` | Wymaga sesji i kompletu ważnych danych profilu. Zapisuje dane właściciela, zwraca `void`. `InvalidInputException` przy błędzie danych, `AccountConflictException` przy e-mailu innego konta. | `profiles.updateProfile(sid, new UpdateProfileRequest(firstName, lastName, email))` |
| `changeLogin` | Wymaga sesji. Zapisuje nowy kanoniczny login właściciela i zwraca `void`. `InvalidInputException` przy błędzie danych, `AccountConflictException` przy loginie innego konta. | `profiles.changeLogin(sid, newLogin)` |
| `changePassword` | Wymaga sesji i poprawnego starego hasła. Zwraca `void`, unieważnia wszystkie sesje właściciela. `InvalidCredentialsException` przy złym starym haśle, `InvalidInputException` przy złym nowym haśle. | `profiles.changePassword(sid, oldPassword, newPassword)` |
| `changeUserRole` | Wymaga aktualnej roli ADMIN. Ustawia globalną rolę konta `id`, zwraca `void`. `AccessDeniedException` dla innej roli, `InvalidInputException` przy `null` w `id` lub roli, `UserNotFoundException` przy braku celu po autoryzacji. | `profiles.changeUserRole(sid, id, Role.ORGANIZER)` |
| `getAllUsers` | Wymaga aktualnej roli ADMIN. Zwraca listę wszystkich kont, bez paginacji i gwarancji kolejności. `AccessDeniedException` dla innej roli. | `profiles.getAllUsers(sid)` |
| `findUserName` | Zaufany moduł. Zwraca ID, imię i nazwisko konta, a przy braku konta `Optional.empty()`. `InvalidInputException` przy `null` ID. | `profiles.findUserName(id)` |
| `findUserNames` | Zaufany moduł. Pusta kolekcja daje pustą listę. Wynik zawiera jedynie istniejące ID, bez duplikatów i gwarancji kolejności. `InvalidInputException` dla kolekcji `null` lub elementu `null`. | `profiles.findUserNames(ids)` |
| `findUserContact` | Zaufany moduł. Zwraca ID i e-mail, a przy braku konta `Optional.empty()`. `InvalidInputException` przy `null` ID. | `profiles.findUserContact(id)` |

Publiczne rekordy i enum znajdują się w `pl.eduevent.users.api`. Pola rekordów odczytuje się akcesorami, np. `identity.role()`. Daty Java są typu `java.time.Instant`.

| Typ | Komponenty w kolejności konstruktora |
|---|---|
| `RegisterRequest` | `String login, String password, String firstName, String lastName, String email` |
| `UpdateProfileRequest` | `String firstName, String lastName, String email` |
| `SessionDto` | `UUID sessionId, Instant expiresAt` |
| `AuthenticatedUserDto` | `UUID id, Role role` |
| `UserProfileDto`, `AdminUserDto` | `UUID id, String login, String firstName, String lastName, String email, Role role` |
| `UserNameDto` | `UUID id, String firstName, String lastName` |
| `UserContactDto` | `UUID id, String email` |
| `Role` | `ADMIN, ORGANIZER, PARTICIPANT` |

`InvalidInputException`, `InvalidCredentialsException`, `InvalidSessionException`, `AccessDeniedException`, `UserNotFoundException` i `AccountConflictException` są wyjątkami typu `RuntimeException` z tego samego pakietu. Używaj typu do rozpoznawania przyczyny. W szczególności importuj `pl.eduevent.users.api.AccessDeniedException`, gdy obsługujesz wyjątek modułu.

```java
package pl.eduevent.integration;

import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;
import pl.eduevent.users.api.AuthenticatedUserDto;
import pl.eduevent.users.api.IAuth;
import pl.eduevent.users.api.IUserProfile;
import pl.eduevent.users.api.UserNameDto;

@Component
public class AccountLookup {
    private final IAuth auth;
    private final IUserProfile profiles;

    public AccountLookup(IAuth auth, IUserProfile profiles) {
        this.auth = auth;
        this.profiles = profiles;
    }

    public AuthenticatedUserDto identity(UUID sessionId) {
        return auth.validateSession(sessionId);
    }

    public Optional<UserNameDto> organizerName(UUID organizerId) {
        return profiles.findUserName(organizerId);
    }
}
```

Klasy `AuthService` i `UserService`, encje `UserEntity` i `SessionEntity`, modele domenowe, `PersistenceMapper`, repozytoria, adaptery i klasy `web` są szczegółami implementacji. Moduły 2–8 używają wyłącznie publicznego pakietu i wywołań Java w ramach tego samego monolitu.

## 5. Integracja modułów 2–8

Przykłady zakładają wstrzyknięte `IAuth auth` i `IUserProfile profiles` zgodnie z poprzednią sekcją oraz import `pl.eduevent.users.api.Role` w przykładach używających enumu. Zmienne `organizerId`, `participantIds` i inne dane biznesowe pochodzą z modułu wywołującego. Fragmenty pokazują miejsca wywołań kontraktu.

### Wszystkie moduły

```java
var caller = auth.validateSession(sessionId);
var accountId = caller.id();
var currentRole = caller.role();
```

W operacji wymagającej zalogowania odczytaj tożsamość z sesji i stosuj własne reguły dostępu do zasobu. Odrzuć nieważną sesję. Jedna globalna rola nie zastępuje sprawdzenia właściciela wydarzenia, zapisu ani raportu.

### Moduł 2 — zarządzanie wydarzeniami

Przy operacji organizatora odczytaj aktualną rolę i porównaj ID z organizatorem zapisanym przy wydarzeniu. Przykład reguły dla edycji przez organizatora. Ewentualne inne uprawnienia do wydarzeń definiuje Moduł 2. Nazwisko organizatora pobierz po zweryfikowaniu dostępu.

```java
var caller = auth.validateSession(sessionId);
if (caller.role() != Role.ORGANIZER || !caller.id().equals(organizerId)) {
    throw new pl.eduevent.users.api.AccessDeniedException();
}
var organizer = profiles.findUserName(organizerId);
```

### Moduł 3 — katalog i wyszukiwanie wydarzeń

Pobierz imię i nazwisko dla organizatora wydarzenia, które katalog może pokazać. Wywołanie zwraca minimum danych, a pusty wynik można obsłużyć w prezentacji wydarzenia.

```java
var organizerLabel = profiles.findUserName(organizerId)
        .map(name -> name.firstName() + " " + name.lastName());
```

### Moduł 4 — zapisy i listy rezerwowe

Użyj ID odczytanego z sesji przy zapisie i rezygnacji. Moduł 4 sprawdza aktualną rolę według swoich reguł, dostęp do wydarzenia i właściciela zapisu. ID dostarczone w body nie potwierdza tożsamości.

```java
var caller = auth.validateSession(sessionId);
var participantId = caller.id();
var participantRole = caller.role();
```

### Moduł 5 — kalendarz i harmonogram

Ustal właściciela prywatnego harmonogramu z sesji. Zdarzenia i zapisy pobierz przez kontrakty modułów odpowiedzialnych za te dane.

```java
var scheduleOwnerId = auth.validateSession(sessionId).id();
```

### Moduł 6 — obecność i frekwencja

Po sprawdzeniu roli i prawa do listy obecności pobierz nazwy użytkowników wybranych na podstawie zapisów. Dopasuj odpowiedzi po UUID, ponieważ kolejność odpowiedzi jest nieokreślona, a brakujące konta są pomijane. Dla pojedynczego uczestnika można użyć `findUserName(participantId)`.

```java
var names = profiles.findUserNames(participantIds);
for (var name : names) {
    var participantId = name.id();
    var displayName = name.firstName() + " " + name.lastName();
    // Associate the display name with the attendance row for participantId.
}
```

### Moduł 7 — powiadomienia

Zaufane zadanie backendowe może pobrać kontakt bez sesji, gdy reguły powiadomienia wskazały właściwego odbiorcę. Obsłuż pusty wynik i ogranicz dostęp do skutków wysyłki i adresów e-mail.

```java
var recipientEmail = profiles.findUserContact(recipientId)
        .map(contact -> contact.email());
```

### Moduł 8 — panel administracyjny i raporty

Przedstaw rzeczywistą sesję administratora. Lista zawiera rolę każdego konta, a aktualność uprawnień jest ponownie sprawdzana także przy zmianie roli. Dostęp do raportów i pozostałych zasobów panelu określa Moduł 8.

```java
var accounts = profiles.getAllUsers(adminSessionId);
var roles = accounts.stream().map(account -> account.role()).toList();
profiles.changeUserRole(adminSessionId, targetUserId, Role.ORGANIZER);
```

## 6. Sesje i bezpieczeństwo

- **Cykl życia.** Rejestracja tworzy konto z rolą `PARTICIPANT`. Poprawne logowanie zapisuje aktywną sesję z `UUID.randomUUID()`, właścicielem i dwiema datami. Jest to przechowywane w bazie poświadczenie typu Bearer. Może istnieć wiele aktywnych sesji tego samego konta.
- **Ważność.** Zegar UTC i `Instant` wyznaczają przedział `createdAt <= now < expiresAt`. Domyślnie trwa 24 godziny. `SESSION_TTL` jest wczytywane przy starcie i dotyczy nowych sesji. Czas utworzenia i TTL mają precyzję mikrosekund. Odczyt nie wydłuża sesji. Wylogowanie zmienia flagę tylko przedstawionej sesji. Zmiana hasła unieważnia wszystkie aktywne sesje konta w tej samej transakcji co zmiana hasha.
- **Autoryzacja.** Łańcuch Spring Security obejmuje trasy Modułu 1. Filtr sprawdza Bearer i przypisuje rolę z aktualnego konta. Serwisy ponownie egzekwują kontrolę również dla bezpośrednich wywołań Java. Operacje własnego profilu biorą właściciela z sesji, a lista kont i zmiana roli wymagają aktualnego ADMIN. Sesja przechowuje właściciela, a nie kopię roli. Administrator może zmienić własną rolę, a kod nie wymusza zachowania ostatniego administratora.
- **Hasła i dane.** Spring Security `BCryptPasswordEncoder` używa kosztu 12 i soli dla każdego hasha. Logowanie dla poprawnie sformatowanego, nieznanego loginu korzysta z hasha zastępczego, a błędy danych logowania mają wspólną odpowiedź. Reguły wejścia stosuje `UserValidation`, a adapter JSON wymaga zgodności pól. Login i e-mail po normalizacji podlegają ograniczeniom UNIQUE.
- **Ujawnianie danych.** DTO jawnie ograniczają pola. Odpowiedź na logowanie zawiera token, zaś profil i lista kont nie zawierają danych sesji ani hashy. Pola haseł w żądaniach Jackson są tylko do odczytu z JSON przez serwer (`WRITE_ONLY` z perspektywy serializacji). Reprezentacje diagnostyczne żądań haseł, `SessionDto` i `SessionPrincipal` pomijają sekrety. Konfiguracja JDBC ogranicza szczegóły błędów PostgreSQL.

Implementacja używa serwerowej sesji w bazie i stateless po stronie Spring Security. Zakres nie obejmuje JWT, tokenów odświeżania, blokady logowania, weryfikacji e-maila ani okresowego usuwania sesji. Dla przyszłego wdrożenia ustal TLS, ochronę nagłówków i danych w logach, zakres dostępu do tabel sesji, zarządzanie sekretami i retencję rekordów. To ustalenia infrastrukturalne.

## 7. PostgreSQL i ORM

Migracja [V1__create_users_and_sessions.sql](../src/main/resources/db/migration/V1__create_users_and_sessions.sql) jest źródłem schematu. Wszystkie kolumny są wymagane. UUID generuje aplikacja.

| Tabela | Kolumny | Klucze, indeksy i ograniczenia |
|---|---|---|
| `users` | `id uuid`, `login varchar(64)`, `password_hash varchar(255)`, `first_name varchar(100)`, `last_name varchar(100)`, `email varchar(254)`, `role varchar(16)` | PK `id`. `uq_users_login` i `uq_users_email` wymuszają unikalność i tworzą indeksy. Login i e-mail mają kolację `C`. CHECK sprawdza kanoniczny login, znormalizowany e-mail i trzy dozwolone role. |
| `user_sessions` | `id uuid`, `user_id uuid`, `created_at timestamptz`, `expires_at timestamptz`, `is_active boolean` | PK `id`. FK `user_id → users.id` bez kaskady. CHECK wymaga `expires_at > created_at`. Indeks `ix_user_sessions_user_id` wspiera wyszukiwanie sesji właściciela. |

Jedno konto ma zero lub więcej sesji, każda sesja ma jednego właściciela. `UserEntity` mapuje rolę przez `EnumType.STRING`, a `SessionEntity` mapuje właściciela jako pole UUID bez asocjacji encji. Hibernate używa `Instant` z konfiguracją UTC. `JpaUserRepository` i `JpaSessionRepository` są wewnętrznymi repozytoriami Spring Data. Adaptery implementują porty, odwzorowują encje przez `PersistenceMapper` i kontrolują odczyty z blokadą, operacje zapisu oraz zbiorcze unieważnienie sesji. Przy starcie Flyway migruje schemat, a Hibernate uruchamia `ddl-auto=validate` z wyłączonym open-in-view.

Inne moduły przechowują `UUID` konta (w PostgreSQL `uuid`). Nie przechowują UUID sesji jako FK do użytkownika. ID jest stabilne przy zmianie loginu, e-maila i roli. Pobierają aktualną nazwę i kontakt przez publiczne kontrakty. Ewentualne klucze obce między modułami wymagają uzgodnienia zarządzania wspólnym schematem. Migracja Modułu 1 definiuje wyłącznie własne tabele i FK sesji.

### Transakcje, integralność i współbieżność

- `AuthService` i `UserService` wyznaczają transakcje na granicy operacji aplikacyjnych. Walidacja sesji i metody odczytu profilu, katalogu i listy kont są oznaczone `readOnly = true`. Metody adaptera pobierające konto z blokadą wymagają już otwartej transakcji (`Propagation.MANDATORY`).
- `JpaUserRepository` używa `PESSIMISTIC_WRITE` przy wyszukiwaniu konta po loginie lub UUID. Logowanie, zmiana hasła, wylogowanie i edycja konta synchronizują się na tym samym wierszu. Operacje zapisu wymagające sesji sprawdzają ją ponownie po uzyskaniu blokady. Przy zmianie roli dwóch różnych kont serwis pozyskuje blokady według kolejności UUID i sprawdza ponownie uprawnienia po zablokowaniu konta wywołującego.
- Adapter odłącza encję od kontekstu persystencji po mapowaniu na domenę, aby kolejny odczyt nie zwrócił starego obiektu zarządzanego przez Hibernate. Walidacja ponownie sprawdza sesję po odczycie roli, bo w `READ COMMITTED` unieważnienie może zatwierdzić się między odczytami.
- Wstępny odczyt loginu lub adresu pomaga wykryć konflikt, a o wyniku współbieżnego zapisu rozstrzyga PostgreSQL. `UserRepositoryAdapter` wykonuje `saveAndFlush` w transakcji, dzięki czemu błąd ograniczenia jest dostępny w adapterze. SQLSTATE `23505` dla `uq_users_login` lub `uq_users_email` daje `AccountConflictException` (HTTP 409).
- Zapis nowego hasha i zbiorcze unieważnienie sesji tworzą jedną transakcję. Błąd unieważnienia wycofuje zmianę hasła. Test `AccountServiceIT.loginWaitingForPasswordRotationRechecksTheUpdatedHash` sprawdza, czy opóźnione logowanie odrzuci stare hasło. Synchronizację testu potwierdza rzeczywista kolejka blokad PostgreSQL odczytana przez `pg_blocking_pids`.

### Podłączenie docelowej bazy

1. Uzgodnij instancję PostgreSQL, nazwę bazy, schemat, konto, politykę połączeń i numer migracji. Sprawdź zgodność `V1` z historią Flyway oraz czy nazwy tabel są wolne. Użyj uzgodnionego schematu, którego szuka konfiguracja Flyway i JPA.
2. Skonfiguruj `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` i w razie potrzeby `SESSION_TTL`. Obecna konfiguracja korzysta z tego samego datasource dla Flyway i aplikacji. Jeśli wdrożenie rozdziela uprawnienia migratora i aplikacji, zespół wdrożeniowy musi to skonfigurować i zapewnić uprawnienia do operacji aplikacji.
3. Przećwicz migrację w środowisku testowym o tej samej konfiguracji. Sprawdź wpis w `flyway_schema_history` i start Hibernate. Wspólna historia migracji oraz konfiguracja skanowania są uzgadniane przed uruchomieniem w środowisku docelowym.

### Pierwszy administrator

Zarejestruj konto operatora i zweryfikuj jego tożsamość oraz UUID, login i e-mail z profilu. Dane wpisane w formularzu rejestracji same nie potwierdzają właściciela. Uruchom [skrypt operatorski](../scripts/grant-first-admin.sql) jako uprawniony operator PostgreSQL po zastosowaniu migracji. Przykład używa lokalnej bazy i odczytuje identyfikatory bez wpisywania haseł do polecenia.

```powershell
$accountId = Read-Host 'Confirmed account UUID'
$accountLogin = Read-Host 'Confirmed login'
$accountEmail = Read-Host 'Confirmed email'
psql -X -h 127.0.0.1 -p 55432 -U $env:DB_USERNAME -d eduevent -v "account_id=$accountId" -v "account_login=$accountLogin" -v "account_email=$accountEmail" -f scripts/grant-first-admin.sql
```

Skrypt w transakcji blokuje tabelę, sprawdza brak administratora i wymaga dopasowania wszystkich trzech wartości do konta `PARTICIPANT`. Brak dopasowania kończy wykonanie błędem przed COMMIT. Po pierwszym nadaniu kolejne role obsługuje zalogowany administrator przez REST lub `IUserProfile`.

## 8. Uruchomienie i konfiguracja

Ustaw `JAVA_HOME` na zainstalowany JDK 21. Pierwsze użycie wrappera pobiera Maven 3.9.11 i zależności. Przygotuj lokalną bazę PostgreSQL. [README](../README.md#uruchomienie-lokalne) zawiera polecenia PowerShell do uruchomienia kontenera na porcie 55432. Po uruchomieniu bazy:

```powershell
$env:DB_URL = 'jdbc:postgresql://127.0.0.1:55432/eduevent'
$credential = Get-Credential -Message 'Local PostgreSQL credentials'
$env:DB_USERNAME = $credential.UserName
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password
$env:SESSION_TTL = 'PT24H'
.\mvnw.cmd spring-boot:run
```

`DB_URL`, `DB_USERNAME` i `DB_PASSWORD` są wymagane do startu aplikacji. `SESSION_TTL` jest opcjonalnym czasem ISO 8601, domyślnie `PT24H`. Wartość musi być dodatnia i dawać co najmniej mikrosekundę po obcięciu precyzji. Plik konfiguracji to [application.properties](../src/main/resources/application.properties).

| Polecenie PowerShell | Przeznaczenie |
|---|---|
| `.\mvnw.cmd compile` | Kompilacja |
| `.\mvnw.cmd test` | Testy Surefire bez Dockera i bez własnej bazy |
| `.\mvnw.cmd clean verify` | Czysty build, testy Surefire i Failsafe oraz JAR. Docker udostępnia PostgreSQL przez Testcontainers. |
| `java -jar target/eduevent-0.1.0-SNAPSHOT.jar` | Uruchomienie zbudowanej aplikacji z obecnymi zmiennymi środowiska |

Na macOS i Linuksie zamień `.\mvnw.cmd` na `./mvnw`. Pobierz OpenAPI z `http://localhost:8080/openapi/module-1.yaml` albo użyj [pliku YAML](../src/main/resources/static/openapi/module-1.yaml) w wybranym narzędziu Swagger. Aplikacja publikuje statyczny kontrakt, bez wbudowanego Swagger UI i generowanego `/v3/api-docs`.

## 9. Testy i stan implementacji

Ponowne `.\mvnw.cmd -B -ntp clean verify` wykonane 30 listopada 2026 na JDK 21.0.2 zakończyło się `BUILD SUCCESS`. **68 testów Surefire i 18 integracyjnych Failsafe, łącznie 86.** Brak niepowodzeń, błędów i pominięć. Testy integracyjne korzystały z izolowanych kontenerów PostgreSQL. Wymagania poniżej są zrealizowane w zakresie Modułu 1, a WF-07 opisuje dostępne kontrakty. Raporty lądują w `target/surefire-reports` i `target/failsafe-reports`.

| Wymaganie | Realizacja | Wybrane testy regresji |
|---|---|---|
| WF-01 Rejestracja | `AuthService.register` normalizuje dane, sprawdza ich unikalność i zapisuje uczestnika. | `AuthServiceTest.registrationPersistsCanonicalParticipantWithPasswordHashAndNoSession`, `PersistenceIT.concurrentInsertsProduceOneAccountAndOneTypedConflict` |
| WF-02 Logowanie i wylogowanie | `AuthService` weryfikuje hasło, zapisuje sesję serwerową i unieważnia sesję przedstawioną przy wylogowaniu. | `AuthServiceTest.invalidCredentialsGiveOneGenericErrorAndNeverCreateASession`, `AuthServiceTest.logoutInvalidatesOnlyPresentedSession`, `SessionTest.validFromCreationUntilExclusiveExpiry` |
| WF-03 Własny profil i login | `UserService` ustala właściciela z aktywnej sesji i stosuje reguły zmian w `User`. | `UserServiceTest.eachRoleEditsOnlyItsOwnProfileAndCanRetainUnchangedIdentifiers`, `AccountHttpIT.editsAreScopedToSessionOwnerAndLogoutRevokesPresentedToken` |
| WF-04 Zmiana hasła | `UserService.changePassword` sprawdza stare hasło, zapisuje nowy skrót i odwołuje sesje właściciela. | `AccountHttpIT.passwordRotationChecksOldPasswordAndRevokesEveryOwnerSession`, `AccountServiceIT.sessionWriteFailureRollsBackPasswordChange` |
| WF-05 Administracja | `UserService.getAllUsers` i `changeUserRole` wymagają aktualnej roli ADMIN. | `UserServiceTest.requiresAdministratorBeforeListingOrLookingUpTarget`, `AccountServiceIT.existingSessionGainsAndLosesAdminAccessImmediately` |
| WF-06 Kontrola dostępu | `AuthService.validateSession` pobiera aktualną rolę konta. `BearerSessionFilter` uwierzytelnia wywołanie HTTP, a serwisy sprawdzają uprawnienia także dla wywołań Java. | `AccountHttpIT.guestsCannotUseAnyProtectedOperationAndOnlyAnActiveBearerAuthenticates`, `UserServiceTest.everyDirectProtectedOperationRejectsMissingSession` |
| WF-07 Integracja modułów | `IAuth` dostarcza tożsamość i rolę. `IUserProfile` udostępnia profil, dane nazwiskowe, kontakt oraz listę administracyjną przez odrębne operacje. | `AccountServiceIT.directoryViewsReturnCurrentNamesAndContactsForRequestedIds`, `ContractDtoTest.directoryViewsContainOnlyDataNeededByTheirConsumers` |
| WNF-01 Ochrona haseł | `PasswordHasher` używa BCrypt z kosztem 12 i losową solą. Żądania przyjmują hasło wyłącznie do zapisu, a odpowiedzi profilu i listy zawierają jawnie określone pola. | `PasswordHasherTest.independentlySaltsHashesAndVerifiesExactInput`, `ContractDtoTest.registrationAcceptsPasswordWithoutSerializingOrPrintingIt` |
| WNF-02 Walidacja | `UserValidation` stosuje te same reguły dla wywołań Java i HTTP. `AccountJsonConfiguration` sprawdza kształt i typy pól żądania. Migracja wymusza integralność referencyjną, unikalność i dopuszczalne role. | `UserValidationTest.passwordsKeepWhitespaceAndAreBoundedInCodePointsAndUtf8Bytes`, `PersistenceIT.databaseRejectsUnknownRolesAndNoncanonicalIdentity`, `AccountHttpIT.adminChangesTakeEffectOnExistingSessionsAndNumericRolesAreRejected` |

`OpenApiContractTest.documentsEveryModuleRouteAndResolvesEveryReference` porównuje dziewięć par metoda–ścieżka i kody sukcesu z kontrolerami oraz rozwiązywalność odwołań w YAML. `AccountHttpIT` sprawdza też publikację OpenAPI i odpowiedź 401 przez rzeczywisty port osadzonego Tomcata. Historia sześciu etapów znajduje się w [dzienniku postępu](IMPLEMENTATION_PROGRESS.md).

## 10. Otwarte kwestie integracyjne

| Obszar | Stan bieżący | Decyzja dla architektów |
|---|---|---|
| Docelowy PostgreSQL | Integrację zweryfikowano na kontenerach PostgreSQL 17.11, z konfiguracją przez env. | Wybrać wersję, instancję, schemat, uprawnienia, sposób migracji i zarządzanie sekretami. |
| Wspólny monolit | `EduEventApplication` uruchamia Moduł 1 i jego komponenty. | Ustalić główną konfigurację aplikacji, skanowanie komponentów, encji i repozytoriów oraz kolejność łańcuchów Security. Potwierdzić ścieżki zewnętrzne, origin i konfigurację proxy lub gatewaya. |
| Tabele i Flyway | `users`, `user_sessions`, migracja `V1`. | Potwierdzić nazwy i numerację we wspólnej historii migracji. Rozstrzygnąć politykę FK między modułami przed tworzeniem ich tabel. |
| Transport sesji | Jeden nagłówek Bearer z nieprzezroczystym UUID. | Potwierdzić transport docelowy i sposób bezpiecznego odtwarzania sesji klienta. Zmianę transportu uzgodnić wspólnie z konfiguracją CSRF i CORS. |
| Czas i retencja sesji | Domyślnie 24 godziny, bez mechanizmu przedłużania i automatycznego usuwania. | Potwierdzić docelowy TTL, zasady retencji i odpowiedzialność za czyszczenie starych rekordów. |
| Wewnętrzny katalog nazw i kontaktów | W zaufanej JVM metody nie wymagają sesji, a wywołujący odpowiada za uprawnienia do zasobu i wybór kont. | Określić zakres odbiorców, cel odczytu, reguły dla zadań w tle oraz ograniczenia ekspozycji danych osobowych. |
| Wdrożenie i wymagania globalne | Uruchamialny JAR Spring Boot z osadzonym Tomcatem. Slajd 11 architektury pokazuje węzeł Payara. Weryfikacja objęła funkcjonalność z izolowaną bazą. | Potwierdzić środowisko wdrożenia, TLS, szyfrowanie danych w spoczynku oraz kryteria SLA i wydajności. |

## 11. Przekazanie kolejnemu agentowi AI

- Frontend korzysta z dziewięciu operacji pod `/api/v1`. Po logowaniu sprawdza profil i bieżącą rolę przez `GET /api/v1/users/me`. UUID sesji jest poświadczeniem, UUID konta identyfikatorem zasobu. Obsłuż ponowne logowanie po zmianie hasła i ponowne ustalenie roli po 403.
- Moduły 2–8 wstrzykują `pl.eduevent.users.api.IAuth` i `pl.eduevent.users.api.IUserProfile`. Korzystają z istniejącego logowania, sesji, profilu, globalnych ról i odczytów katalogowych. Sprawdzają własność oraz uprawnienia do własnych zasobów przed wykorzystaniem danych katalogu.
- Punkty odniesienia to [IAuth](../src/main/java/pl/eduevent/users/api/IAuth.java), [IUserProfile](../src/main/java/pl/eduevent/users/api/IUserProfile.java), [kontrolery](../src/main/java/pl/eduevent/users/web), [OpenAPI](../src/main/resources/static/openapi/module-1.yaml), [konfiguracja HTTP](../src/main/java/pl/eduevent/users/web/AccountHttpSecurity.java), [serwisy](../src/main/java/pl/eduevent/users/application), [walidacja domenowa](../src/main/java/pl/eduevent/users/domain/UserValidation.java), [migracja](../src/main/resources/db/migration/V1__create_users_and_sessions.sql) i [testy](../src/test/java/pl/eduevent/users).
- Przed integracją wdrożeniową sprawdź uzgodnienia bazy, Flyway, wspólnego łańcucha Security i dostępu do katalogu. Zmiany publicznego kontraktu uzgadniaj z jego odbiorcami.

# Moduł 1 — notatki implementacyjne

## Granice modułu

`EduEventApplication` uruchamia modularny monolit. Zespoły integrujące się z kontami importują typy z `pl.eduevent.users.api`. Kod źródłowy modułu znajduje się w `src/main/java/pl/eduevent/users`, a testy w odpowiadających mu pakietach pod `src/test/java`.

| Pakiet lub plik | Odpowiedzialność |
|---|---|
| `api` | `IAuth`, `IUserProfile`, wspólny typ `Role`, DTO i wyjątki rozpoznawane przez wywołujące moduły. |
| `domain`, `application` | Reguły konta i sesji w `User`, `Session` i `UserValidation`. `AuthService` i `UserService` wykonują operacje w transakcjach i realizują oba publiczne interfejsy. |
| `port`, `infrastructure/persistence` | `UserRepository` i `SessionRepository` opisują dostęp do danych. Adaptery tłumaczą model domenowy na encje za pomocą `PersistenceMapper` i korzystają z repozytoriów Spring Data. |
| `infrastructure/security`, `web` | Konfiguracja hashera i zegara, kontrolery REST, filtr Bearer, reguły Spring Security oraz lokalne mapowanie wyjątków na `ProblemDetail`. Ścisła deserializacja JSON dotyczy typów wejściowych tego modułu. |
| `src/main/resources` | `application.properties` wiąże konfigurację z otoczeniem. Flyway tworzy tabele za pomocą `db/migration/V1__create_users_and_sessions.sql`, Hibernate przy starcie sprawdza zgodność mapowania. `static/openapi/module-1.yaml` opisuje kontrakt HTTP. |
| `scripts/grant-first-admin.sql` | Operator bazy nadaje rolę pierwszemu administratorowi na wskazanym, zarejestrowanym koncie. Kolejnymi nadaniami roli zarządza administrator przez API. |

Build korzysta z Maven 3.9.11 i kompiluje dla Javy 21. Weryfikację wykonano na JDK 21.0.2. Spring Boot 3.5.16 zarządza wersjami zależności, w tym Spring Security 6.5.11, Spring Data JPA 3.5.13, Hibernate ORM 6.6.53.Final, Flyway 11.7.2 i PostgreSQL JDBC 42.7.11. Testy korzystają z JUnit Jupiter 5.12.2, Mockito 5.17.0 i Testcontainers 1.21.4. Izolowane kontenery uruchamiały PostgreSQL 17.11.

## Pokrycie wymagań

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

Test `OpenApiContractTest.documentsEveryModuleRouteAndResolvesEveryReference` porównuje metody, ścieżki i kody sukcesu kontrolerów z dokumentem OpenAPI. Wyniki weryfikacji etapów i identyfikatory commitów zawiera lokalny raport `docs/IMPLEMENTATION_PROGRESS.md`. Polecenia uruchomienia, przykłady Java oraz procedurę nadania pierwszej roli ADMIN opisuje [README](README.md).

## Decyzje względem UML

- **Tożsamość.** Na slajdzie 11 modułu wywołanie zmiany roli używa sesji wewnątrz operacji. Kontrakty chronione przyjmują jawny `sessionId`. Dla operacji własnego profilu identyfikator konta wynika z sesji. Parametr `userId` w operacji administratora określa konto docelowe.
- **Role.** Enum ma trzy wartości z diagramu klas. Gość ze slajdu 4 jest aktorem niezalogowanym. Publiczna rejestracja przydziela PARTICIPANT. Metoda domenowa `changeRole` obsługuje zmianę po autoryzacji w serwisie, także ponowne przypisanie tej samej roli.
- **Kontrakty.** Bezpieczne DTO ograniczają dane do potrzeb odbiorcy. Repozytoria zwracają `Optional` dla pojedynczych odczytów, metody modyfikujące sygnalizują niepowodzenie typowanym wyjątkiem. Wymagany na diagramie port IPersistence realizują dwa porty repozytoriów i ich adaptery.
- **Sesje.** `UUID.randomUUID()` tworzy poświadczenie przekazywane w jednym nagłówku Bearer. `Clock` i `Instant` wyznaczają czas UTC, a kolumny `timestamptz` zachowują go z dokładnością mikrosekund. Sesja jest ważna w przedziale od utworzenia włącznie do wygaśnięcia wyłącznie. `SESSION_TTL` domyślnie wynosi 24 godziny. Rola jest odczytywana z konta przy każdej walidacji.
- **Walidacja.** Login i adres e-mail przechodzą `strip()` oraz zamianę liter na małe według `Locale.ROOT`. Login ma 3–64 znaki ASCII, adres do 254 znaków, a imię i nazwisko po 1–100 punktów kodowych Unicode. Hasło zachowuje spacje i wielkość liter, wymaga co najmniej 15 punktów kodowych i mieści się w limicie BCrypt wynoszącym 72 bajty UTF-8.

## Integralność przy współbieżnym zapisie

Wstępny odczyt loginu lub adresu e-mail umożliwia szybkie wykrycie konfliktu. Unikalność obu pól rozstrzyga PostgreSQL. Adapter wywołuje `saveAndFlush` w transakcji i przekształca naruszenie jednej z dwóch nazwanych reguł UNIQUE w `AccountConflictException` (HTTP 409). Mapowanie błędu opiera się na kodzie SQLSTATE i nazwie ograniczenia.

Logowanie, edycja i zmiana hasła synchronizują się na wierszu konta przez `PESSIMISTIC_WRITE`. Przy operacji zapisu serwis ponownie sprawdza ważność sesji po zdobyciu blokady. Przy zmianie roli dwóch różnych kont serwis pozyskuje blokady w kolejności UUID i sprawdza uprawnienie administratora po zablokowaniu jego konta. Adaptery odłączają encję po odwzorowaniu na model domenowy, aby następny odczyt w transakcji mógł zobaczyć zatwierdzone zmiany.

Zmiana hasła oraz zbiorcze unieważnienie sesji należą do jednej transakcji. Testy na PostgreSQL sprawdzają odrzucenie logowania starym hasłem po oczekiwaniu na blokadę i wycofanie zmiany hasła po błędzie zapisu sesji. `AccountServiceIT.loginWaitingForPasswordRotationRechecksTheUpdatedHash` synchronizuje wywołania na podstawie rzeczywistej kolejki blokad bazy.

## Do uzgodnienia z architektami

- Potwierdzić nazwy tabel, schemat i numer migracji Flyway przed włączeniem modułu do wspólnej bazy. Zespół infrastruktury ustala termin tworzenia docelowej bazy, dostęp operatora i sposób przekazywania sekretów.
- Potwierdzić transport Bearer, czas życia sesji i porządek łańcuchów Spring Security przy włączaniu modułu do wspólnego gatewaya. Ochrona CSRF jest wyłączona dla ścieżek kont obsługiwanych za pomocą nagłówka Bearer.
- Uzgodnić granice zaufania dla odczytów nazwisk i kontaktów we wspólnej JVM. Odbiorca sprawdza prawo do własnego zasobu i przekazuje wybrane ID. Zgodnie ze slajdami 6 i 14 modułu lista obecności korzysta z nazwisk wybranych kont. Kalendarz pobiera tożsamość z Modułu 1, a listę wydarzeń ze źródeł wydarzeń i zapisów. Doprecyzowuje to szerszy opis zależności na slajdach 26 i 28 architektury.
- Ustalić TLS, szyfrowanie danych w spoczynku, środowisko wdrożenia i pomiary wydajności oraz dostępności na poziomie całego systemu. Testy modułu weryfikują zachowanie aplikacji i jej współpracę z izolowaną bazą PostgreSQL.

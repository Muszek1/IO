# EduEvent — konta i wydarzenia

Lokalna wersja integracyjna Modułu 1 (konta i sesje) oraz Modułu 2 (wydarzenia).

![Java 25](https://img.shields.io/badge/Java-25-B45309?style=flat-square)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-2F6F38?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-19-305D83?style=flat-square)
![Hibernate](https://img.shields.io/badge/Hibernate-7.4-59666B?style=flat-square)
![Maven](https://img.shields.io/badge/Maven-3.9.11-9D2449?style=flat-square)
![JUnit 6](https://img.shields.io/badge/JUnit-6-8A3A32?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-local%20%26%20tests-17649E?style=flat-square)
![REST API](https://img.shields.io/badge/REST%20API-OpenAPI%203.1-476234?style=flat-square)

## O projekcie

EduEvent to projekt systemu do zarządzania akademickimi wydarzeniami edukacyjnymi i naukowymi. Moduł 1 dostarcza uwierzytelnianie, zarządzanie kontami i globalne role. Backend modułu jest ukończony i ma własne REST API oraz kontrakty Java przewidziane do włączenia do wspólnego modularnego monolitu.

## Funkcjonalności

- Rejestracja użytkowników, logowanie i wylogowanie.
- Sesje serwerowe z czasem ważności i unieważnianiem.
- Odczyt i edycja własnego profilu, zmiana loginu i hasła.
- Lista kont i zarządzanie rolami przez administratora.
- Kontrola dostępu na podstawie ważnej sesji i aktualnej roli.
- Walidacja danych, unikalność loginów i adresów e-mail oraz haszowanie haseł BCrypt.
- Publiczne kontrakty Java dla pozostałych modułów.

## Stos technologiczny

| Technologia | Wersja | Zastosowanie |
|---|---|---|
| Java | 25 | Aplikacja i kontrakty Java |
| Spring Boot | 4.2.0 | Konfiguracja, Spring MVC i osadzony Tomcat |
| Spring Security | 7.2.0 | Weryfikacja Bearer, autoryzacja i BCrypt |
| Spring Data JPA | 4.2.0 | Repozytoria |
| Hibernate ORM | 7.4.15.Final | Mapowanie encji i walidacja schematu |
| PostgreSQL | 19.0 w ostatniej weryfikacji | Konta i sesje |
| Flyway | 12.11.0 | Migracje schematu |
| Maven | 3.9.11 przez wrapper | Kompilacja, testy i pakowanie |
| JUnit Jupiter | 6.1.3 | Testy jednostkowe i integracyjne |
| Mockito | 5.24.0 | Izolacja zależności w testach |
| Testcontainers | 2.0.5 | Izolowane bazy PostgreSQL w Dockerze |
| OpenAPI | 3.1.0 | Kontrakt HTTP |

## Architektura

Kontrolery REST i przyszłe moduły monolitu korzystają z tych samych publicznych interfejsów. Serwisy aplikacyjne implementują interfejsy, wykonują reguły domenowe i korzystają z portów repozytoriów. Adaptery JPA realizują porty i mapują dane w PostgreSQL.

```mermaid
flowchart LR
    REST["REST API"] --> API["IAuth · IUserProfile"]
    Modules["Moduły EduEvent 2–8<br/>punkty integracji"] --> API
    App["AuthService · UserService"] -. implementują .-> API
    App --> Domain["Model domenowy"]
    App --> Ports["Porty repozytoriów"]
    JPA["Adaptery JPA / Hibernate"] -. implementują .-> Ports
    JPA --> DB[(PostgreSQL)]
```

```text
src/main/java/pl/eduevent/users/
├── api/                      publiczne interfejsy, DTO i role
├── application/              serwisy aplikacyjne
├── domain/                   konta, sesje i reguły domenowe
├── port/                     porty repozytoriów
├── infrastructure/
│   ├── persistence/         encje, repozytoria i adaptery JPA
│   └── security/             konfiguracja hashera i zegara
└── web/                      REST API i zabezpieczenia HTTP

src/main/resources/           konfiguracja, migracje i OpenAPI
src/test/java/                testy jednostkowe i integracyjne
docs/                         przewodnik integracyjny
```

## Role użytkowników

| Rola lub stan | Dostęp w Module 1 |
|---|---|
| `ADMIN` | Własne konto i sesje, lista kont oraz zmiana ról |
| `ORGANIZER` | Własne konto i sesje. Uprawnienia do wydarzeń określa odpowiedni moduł. |
| `PARTICIPANT` | Własne konto i sesje. Domyślna rola po rejestracji. |
| Gość | Niezalogowany użytkownik. Ma dostęp do rejestracji i logowania. Enum `Role` obejmuje tylko trzy role kont. |

<a id="uruchomienie-lokalne"></a>

## Szybki start

**1. Wymagania.** Zainstaluj JDK 25, ustaw `JAVA_HOME` i zapewnij dostęp do PostgreSQL. Do uruchomienia lokalnej bazy z przykładu potrzebny jest Docker.
**2. Baza danych.** Przygotuj bazę `eduevent` oraz konto z uprawnieniami do migracji schematu. Przykłady zakładają konto `eduevent_dev` i port `55432`. Przy istniejącej bazie podstaw właściwy JDBC URL i dane logowania.
**3. Konfiguracja.** Ustaw zmienne środowiskowe w terminalu, z którego uruchomisz aplikację. Jeśli tworzysz nową bazę w Dockerze, wpisz wybrane dla niej hasło.

**Windows / PowerShell**

```powershell
$credential = Get-Credential -UserName 'eduevent_dev' -Message 'Hasło lokalnej bazy PostgreSQL'
$env:DB_URL = 'jdbc:postgresql://127.0.0.1:55432/eduevent'
$env:DB_USERNAME = $credential.UserName
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password
```

**Linux / macOS (Bash)**

```bash
export DB_URL='jdbc:postgresql://127.0.0.1:55432/eduevent'
export DB_USERNAME='eduevent_dev'
read -r -s -p 'Hasło lokalnej bazy PostgreSQL: ' DB_PASSWORD
printf '\n'
export DB_PASSWORD
```

Jeśli korzystasz z istniejącej bazy, przejdź do punktu 4. Aby utworzyć bazę w Dockerze, ustaw w bieżącym terminalu `POSTGRES_PASSWORD` na wartość `DB_PASSWORD`.

- PowerShell — `$env:POSTGRES_PASSWORD = $env:DB_PASSWORD`
- Bash — `export POSTGRES_PASSWORD="$DB_PASSWORD"`

Następnie uruchom kontener i poczekaj na `accepting connections`.

```text
docker run --name eduevent-pg-dev -d -p 127.0.0.1:55432:5432 -e POSTGRES_DB=eduevent -e POSTGRES_USER=eduevent_dev -e POSTGRES_PASSWORD postgres:19-alpine
docker exec eduevent-pg-dev pg_isready -h 127.0.0.1 -U eduevent_dev -d eduevent
```

**4. Start.** Gdy baza przyjmuje połączenia, uruchom aplikację z katalogu repozytorium.

| Środowisko | Polecenie |
|---|---|
| Windows / PowerShell | `.\mvnw.cmd spring-boot:run` |
| Linux / macOS | `./mvnw spring-boot:run` |

Flyway zastosuje migrację przy starcie, a Hibernate zweryfikuje schemat. Domyślny adres API to `http://localhost:8080/api/v1`. Zmienna `SESSION_TTL` jest opcjonalna i domyślnie wynosi `PT24H`. Procedurę nadania pierwszej roli ADMIN opisuje [instrukcja uruchomienia frontendu](frontend/README.md#pierwszy-administrator).

### PostgreSQL Modułu 1 (Docker Compose)

Plik [docker-compose.yml](docker-compose.yml) uruchamia PostgreSQL, opcjonalny backend Modułu 1 z lokalnego [Dockerfile](Dockerfile) i opcjonalny pgAdmin. Uruchom ten wariant na osobnej bazie Modułu 1. Domyślny port PostgreSQL to `55432`. Przy pierwszym uruchomieniu wybierz hasło w lokalnym pliku `.env`.

```bash
cp .env.example .env
docker compose config --quiet
docker compose --profile app up -d --build
```

W PowerShell użyj `Copy-Item .env.example .env`. Uzupełnij `POSTGRES_PASSWORD` przed wykonaniem poleceń Docker. Jeśli PostgreSQL uruchamiasz przez Compose, a backend przez Maven Wrapper, ustaw na hoście `POSTGRES_PORT=55432`, `POSTGRES_USER`, `POSTGRES_PASSWORD` oraz, w razie potrzeby, `POSTGRES_DB`. Zmienne `DB_URL`, `DB_USERNAME` i `DB_PASSWORD` mają pierwszeństwo. Compose odczytuje `.env` samodzielnie, a proces Maven wymaga zmiennych w swojej powłoce.

Domyślna konfiguracja wspólnego backendu uruchamia Flyway z V1–V4. Na bazie IO z historią V1/V2 zastosuje tylko V3 i V4. Dotychczasową bazę samodzielnego Modułu 1 uruchamiaj przez profil `standalone`, który włącza wyłącznie funkcje kont i korzysta z jego oryginalnego V1 oraz V4.

We wspólnym backendzie IO zachowaj V1/V2 i historię Flyway. Ustaw `spring.flyway.locations=classpath:db/migration,classpath:db/io-integration,classpath:db/account-lifecycle`, aby zastosować [V3](src/main/resources/db/io-integration/V3__extend_users_with_accounts_and_sessions.sql) i [V4](src/main/resources/db/account-lifecycle/V4__revoke_sessions_when_account_is_disabled.sql). Przećwicz migrację na kopii bazy. Kolizje znormalizowanych e-maili przerywają V3, a ręczna podmiana `users` lub osobna historia Flyway wymaga sprawdzenia schematu.

## REST API

| Metoda | Ścieżka | Operacja | Dostęp |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Utworzenie konta uczestnika | Publiczny |
| POST | `/api/v1/auth/login` | Utworzenie sesji | Publiczny |
| POST | `/api/v1/auth/logout` | Unieważnienie bieżącej sesji | Ważna sesja |
| GET | `/api/v1/users/me` | Własny profil i aktualna rola | Ważna sesja |
| PATCH | `/api/v1/users/me` | Aktualizacja danych profilu | Ważna sesja |
| PATCH | `/api/v1/users/me/login` | Zmiana loginu | Ważna sesja |
| PATCH | `/api/v1/users/me/password` | Zmiana hasła i unieważnienie sesji konta | Ważna sesja |
| GET | `/api/v1/admin/users` | Lista kont i ról | Ważna sesja z rolą `ADMIN` |
| PATCH | `/api/v1/admin/users/{userId}/role` | Zmiana roli konta | Ważna sesja z rolą `ADMIN` |

Operacje chronione używają `Authorization: Bearer <sessionId>`. Kontrakt OpenAPI jest dostępny pod `http://localhost:8080/openapi/module-1.yaml` i jako [plik YAML](src/main/resources/static/openapi/module-1.yaml). Przykłady wywołań opisuje [przewodnik integracyjny](docs/MODULE_1_INTEGRATION_GUIDE.md#rest-api).

## Frontend

Interfejs React + Vite znajduje się w katalogu [`frontend/`](frontend/README.md). Przy działającym backendzie uruchom go poleceniami `npm install` i `npm run dev` z katalogu `frontend`. Aplikacja jest dostępna pod `http://localhost:5173`. Adres backendu dla proxy Vite ustawia zmienna `BACKEND_URL`, domyślnie `http://localhost:8080`.


### Panel wydarzeń

Zaloguj się jako organizator lub administrator i otwórz `#/events`. Żądania wydarzeń używają tej samej sesji Bearer co żądania kont. Szczegóły opublikowanych wydarzeń można odczytać publicznie, a zarządzanie wydarzeniami jest chronione.

Tryb demonstracyjny Modułu 2 wymaga jednocześnie profilu `dev` i flagi `eduevent.dev.stub-auth=true`. Dla normalnej integracji pozostaw tę flagę wyłączoną.
## Integracja z innymi modułami

- `IAuth` obsługuje konta i sesje oraz zwraca tożsamość z aktualną rolą.
- `IUserProfile` udostępnia profil, operacje administratora oraz odczyty nazw i kontaktów dla zaufanych modułów.
- `pl.eduevent.users.api` zawiera oba interfejsy, DTO, role i wyjątki. Moduły monolitu wstrzykują interfejsy przez konstruktor Springa i egzekwują uprawnienia do własnych zasobów.

## Testowanie

| Zakres | Windows / PowerShell | Linux / macOS |
|---|---|---|
| Testy Surefire bez Dockera | `.\mvnw.cmd test` | `./mvnw test` |
| Pełny build i testy integracyjne | `.\mvnw.cmd clean verify` | `./mvnw clean verify` |

JUnit i Mockito sprawdzają logikę domeny i serwisów. Testy integracyjne korzystają z Testcontainers, PostgreSQL oraz Spring MVC. Ostatnia weryfikacja samodzielnego Modułu 1 zaliczyła **91 testów backendu** i **6 testów frontendu**. Build Vite przeszedł pomyślnie.

## Dokumentacja

| Dokument | Od czego zacząć |
|---|---|
| [Przewodnik po API Modułu 1](docs/MODULE_1_INTEGRATION_GUIDE.md) | REST, sesje i interfejsy Java dla pozostałych modułów |
| [OpenAPI](src/main/resources/static/openapi/module-1.yaml) | Kontrakt HTTP do importu w narzędziach API |

## Autorzy

- Piotr Matuszczyk
- Mateusz Krupa

Projekt realizowany w ramach przedmiotu Inżynieria Oprogramowania w roku akademickim 2026/2027.

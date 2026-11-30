# EduEvent

System informatyczny wspierający zarządzanie akademickimi wydarzeniami edukacyjnymi i naukowymi (architektura modularnego monolitu).

## Stos technologiczny
- **Backend:** Java 25 (LTS), Spring Boot 4.2, Spring Data JPA, Spring Security
- **Frontend:** React.js + Vite (katalog `frontend/`)
- **Baza danych:** PostgreSQL 19 + Flyway (wersjonowane migracje SQL)
- **Dokumentacja API:** Swagger / OpenAPI (`springdoc-openapi` 3.2)
- **Testy:** JUnit 5, Mockito, MockMvc
- **Konteneryzacja:** Docker, Docker Compose

## Wymagania wstępne
- **Docker** (Docker Desktop / Docker Engine)
- **Java 25 (JDK 25)** oraz **Maven**
- **Node.js (LTS)** oraz **npm**

## Uruchomienie całego systemu (Baza + Backend + Frontend)

### 1. Uruchomienie bazy danych PostgreSQL (Docker)
```bash
docker compose up -d
```
Opcjonalnie z panelem **pgAdmin** (http://localhost:5050):
```bash
docker compose --profile tools up -d
```
Opcjonalnie cały backend również w Dockerze (PostgreSQL + Spring Boot):
```bash
docker compose --profile app up -d --build
```

### 2. Uruchomienie backendu (Spring Boot)
W pierwszym terminalu (w katalogu głównym repozytorium):
```bash
mvn spring-boot:run
```
*(Jeśli w systemie domyślna zmienna `JAVA_HOME` wskazuje na inną wersję Javy, w PowerShellu ustaw najpierw `$env:JAVA_HOME = 'C:\Program Files\Java\jdk-25.0.3'`.)*

Przy starcie:
- **Flyway** automatycznie wykona migracje z `src/main/resources/db/migration/` i utworzy pełny schemat bazy oraz początkowe kategorie,
- **DevDataInitializer** automatycznie doda testowego organizatora w tabeli `users`, dzięki czemu API działa od razu bez logowania.

Backend nasłuchuje na: `http://localhost:8080`

### 3. Uruchomienie frontendu (React.js)
W drugim terminalu:
```bash
cd frontend
npm install
npm run dev
```
*(Polecenie `npm install` wystarczy uruchomić raz — przy pierwszym uruchomieniu lub po zmianie zależności).*

Panel Organizatora (Moduł 2) jest dostępny pod adresem:
- http://localhost:5173

### 4. Dokumentacja API (Swagger UI)
Po uruchomieniu backendu dostępna pod adresem:
- http://localhost:8080/swagger-ui.html

## Testy automatyczne
```bash
mvn test
```

## Dokumentacja
- [Model bazy danych (ERD)](docs/database-erd.md)

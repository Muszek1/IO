# EduEvent

System informatyczny wspierający zarządzanie akademickimi wydarzeniami edukacyjnymi i naukowymi (architektura modularnego monolitu).

## Stos technologiczny
- **Backend:** Java 25 (LTS), Spring Boot 4.2, Spring Data JPA, Spring Security
- **Baza danych:** PostgreSQL 19 + Flyway (wersjonowane migracje SQL)
- **Dokumentacja API:** Swagger / OpenAPI (`springdoc-openapi` 3.2)
- **Konteneryzacja:** Docker Compose

## Szybki start

### 1. Uruchomienie bazy danych PostgreSQL (Docker)
```bash
docker compose up -d
```
Opcjonalnie z panelem **pgAdmin** (http://localhost:5050):
```bash
docker compose --profile tools up -d
```

### 2. Uruchomienie aplikacji Spring Boot
```bash
mvn spring-boot:run
```
Przy starcie **Flyway** automatycznie wykona migracje z `src/main/resources/db/migration/` i utworzy pełny schemat bazy oraz początkowe kategorie.

### 3. Dokumentacja API (Swagger UI)
Po uruchomieniu aplikacji dostępna pod adresem:
- http://localhost:8080/swagger-ui.html

## Dokumentacja
- [Model bazy danych (ERD)](docs/database-erd.md)

# EduEvent — frontend Modułu 1

Interfejs React + Vite dla kont, sesji i ról. Korzysta wyłącznie z REST API Modułu 1 (`/api/v1`) opisanego w [przewodniku integracyjnym](../docs/MODULE_1_INTEGRATION_GUIDE.md) i [kontrakcie OpenAPI](../src/main/resources/static/openapi/module-1.yaml). Wygląd odwzorowuje frontend referencyjny `IO-main/frontend` (Moduł 2).

## Wymagania

- Node.js 20 lub nowszy (zweryfikowano na Node 26 / npm 11).
- Uruchomiony backend Modułu 1 — zobacz [Szybki start](../README.md#uruchomienie-lokalne).

## Uruchomienie

```bash
cd frontend
npm install
npm run dev
```

Aplikacja działa pod `http://localhost:5173`. Backend nie ma konfiguracji CORS, dlatego serwer Vite przekazuje żądania `/api` do backendu (proxy tego samego origin). Domyślny adres backendu to `http://localhost:8080`. Inny ustawisz zmienną `BACKEND_URL`:

```bash
BACKEND_URL=http://localhost:8081 npm run dev
```

PowerShell: `$env:BACKEND_URL = 'http://localhost:8081'; npm run dev`.

| Polecenie | Przeznaczenie |
|---|---|
| `npm run dev` | Serwer deweloperski z proxy `/api` |
| `npm run build` | Build produkcyjny do `dist/` |
| `npm run preview` | Podgląd buildu z tym samym proxy |
| `npm test` | Testy reguł walidacji (`node --test`, bez dodatkowych zależności) |

Build z `dist/` wymaga serwowania pod tym samym origin co `/api/v1` (proxy lub gateway). Przy innym originie backend musi najpierw dostać politykę CORS — patrz przewodnik, sekcja 3.

## Widoki

| Adres | Dostęp | Zawartość |
|---|---|---|
| `#/register` | Gość | Rejestracja konta uczestnika |
| `#/login` | Gość | Logowanie |
| `#/profile` | Zalogowany | Profil, edycja danych, zmiana loginu i hasła |
| `#/admin` | Rola `ADMIN` | Lista kont, filtrowanie, zmiana ról |

Ukrywanie widoków służy wyłącznie interfejsowi — o dostępie decyduje backend.

## Sesja

- `sessionId` i `expiresAt` są przechowywane w `sessionStorage` (uzgodniona decyzja): odświeżenie karty nie wylogowuje, każda karta ma osobną sesję, nic nie trafia do `localStorage`.
- Po starcie aplikacja pokazuje stan sprawdzania i odtwarza użytkownika dopiero po `200` z `GET /users/me`. Błąd sieci daje ekran z ponowieniem.
- `401` z operacji chronionej kończy sesję lokalnie i wraca do logowania z komunikatem. `403` odświeża profil i widoki, sesja zostaje.
- Po czasie `expiresAt`, przy powrocie do karty i przed wejściem do panelu administratora aplikacja ponownie pyta serwer o profil i rolę.
- Zmiana hasła: `401` jest weryfikowane przez `GET /users/me` (złe stare hasło vs. nieważna sesja); po `204` aplikacja czyści sesję i prosi o logowanie nowym hasłem.
- Wylogowanie bez potwierdzenia serwera (błąd sieci) zostawia sesję i pokazuje przycisk ponowienia.

## Struktura

```text
src/
├── api/          klient REST (accountsApi.js) i reguły walidacji odwzorowane z UserValidation.java
├── auth/         AuthProvider (stan sesji) i routing na hashu
├── components/   pola formularza, okno modalne, znacznik roli
├── pages/        rejestracja, logowanie, profil, panel administratora
├── styles.css    niezmieniona kopia IO-main/frontend/src/styles.css
└── accounts.css  klasy dodane dla widoków Modułu 1
```

## Pierwszy administrator

Zarejestruj konto operatora i potwierdź jego tożsamość. Operator bazy może nadać rolę pierwszemu kontu `ADMIN` przez [skrypt SQL](../scripts/grant-first-admin.sql). Skrypt wymaga UUID, loginu i e-maila aktywnego konta `PARTICIPANT` oraz braku administratora w bazie. Dla kontenera z instrukcji szybkiego startu wykonaj poniższe polecenie z katalogu głównego repozytorium.

```bash
docker exec -i eduevent-pg-dev psql -X -U eduevent_dev -d eduevent \
  -v account_id=<UUID> -v account_login=<login> -v account_email=<email> \
  -f - < scripts/grant-first-admin.sql
```

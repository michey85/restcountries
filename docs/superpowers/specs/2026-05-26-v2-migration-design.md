# Design: RESTCountries v2 Migration with Isolated npm Scripts

**Date:** 2026-05-26  
**Status:** Approved

---

## Goal

Add a faithful implementation of the RESTCountries v2 API alongside the existing v3.1 implementation. The two versions run in isolation — `npm run dev:v2` starts a v2-only server, `npm run dev:v3.1` starts a v3.1-only server. They are never served simultaneously from the same process.

---

## Source Structure

```
src/
├── v2/
│   ├── data/
│   │   └── countries-v2.json       # downloaded from restcountries GitLab (v2 dataset)
│   ├── types/
│   │   └── country.ts              # v2-specific TypeScript interfaces
│   ├── services/
│   │   └── country.service.ts      # v2 search logic (same singleton pattern as v3.1)
│   ├── routes/
│   │   ├── index.ts
│   │   ├── all.route.ts
│   │   ├── name.route.ts
│   │   ├── alpha.route.ts
│   │   ├── currency.route.ts
│   │   ├── lang.route.ts
│   │   ├── capital.route.ts
│   │   ├── region.route.ts
│   │   ├── subregion.route.ts
│   │   └── callingcode.route.ts    # v2-only route (not in v3.1)
│   ├── app.ts                      # Express app mounting /v2 routes
│   └── server.ts                   # HTTP entry point for v2
├── middleware/                      # shared — imported by both versions
│   ├── fieldFilter.ts
│   └── errorHandler.ts
├── data/countries.json             # existing v3.1 dataset, unchanged
├── types/                          # existing v3.1 types, unchanged
├── services/                       # existing v3.1 services, unchanged
├── routes/                         # existing v3.1 routes, unchanged
├── app.ts                          # existing v3.1 app, unchanged
└── server.ts                       # existing v3.1 entry point, unchanged
```

Shared middleware (`fieldFilter`, `errorHandler`) lives in `src/middleware/` and is imported by both versions — no duplication.

---

## Data Source

The v2 country dataset is sourced from the restcountries GitLab repository:

```
https://gitlab.com/restcountries/restcountries/-/raw/master/src/main/resources/countriesV2.json
```

It is saved as `src/v2/data/countries-v2.json` and bundled into the build (same approach as v3.1).

---

## v2 Data Shape

v2 and v3.1 differ significantly in field naming and structure:

| Field | v3.1 | v2 |
|---|---|---|
| `name` | `{ common, official, nativeName }` object | plain string |
| `capital` | `string[]` array | plain string |
| `currencies` | `{ EUR: { name, symbol } }` dict | `[{ code, name, symbol }]` array |
| `languages` | `{ deu: "German" }` dict | `[{ iso639_1, iso639_2, name, nativeName }]` array |
| Calling codes | `idd` object | `callingCodes: string[]` array |
| Alpha2 code | `cca2` | `alpha2Code` |
| Alpha3 code | `cca3` | `alpha3Code` |
| Numeric code | `ccn3` | `numericCode` |
| Native name | inside `name.nativeName` | `nativeName` top-level string |
| Translations | `{ deu: { official, common } }` | `{ de: string, es: string, ... }` flat |

The v2 TypeScript interfaces in `src/v2/types/country.ts` reflect this shape exactly.

---

## v2 Routes

All routes are mounted under `/v2`:

| Route | Description |
|---|---|
| `GET /v2/all` | All countries |
| `GET /v2/name/{name}` | Search by name (partial, case-insensitive; `?fullText=true` for exact) |
| `GET /v2/alpha/{code}` | Search by alpha2Code or alpha3Code |
| `GET /v2/alpha?codes={code};{code}` | Search by multiple codes (semicolon-separated in v2) |
| `GET /v2/currency/{currency}` | Search by currency code or name |
| `GET /v2/lang/{language}` | Search by iso639_1, iso639_2, or language name |
| `GET /v2/capital/{capital}` | Search by capital city |
| `GET /v2/region/{region}` | Filter by region |
| `GET /v2/subregion/{subregion}` | Filter by subregion |
| `GET /v2/callingcode/{callingcode}` | Search by calling code — **v2-only** |

Routes **not present** in v2 (v3.1 only): `/translation`, `/demonym`, `/independent`.

All endpoints support the `?fields=` query parameter (same middleware as v3.1).

---

## npm Scripts

The following scripts are added/updated in `package.json`:

```json
"scripts": {
  "dev":        "tsx watch src/server.ts",
  "dev:v2":     "tsx watch src/v2/server.ts",
  "dev:v3.1":   "tsx watch src/server.ts",
  "build":      "tsc",
  "start":      "node dist/server.js",
  "start:v2":   "node dist/v2/server.js",
  "start:v3.1": "node dist/server.js",
  "test":       "vitest run",
  "test:watch": "vitest"
}
```

`dev` and `dev:v3.1` are identical — `dev` is kept as a backward-compatible alias.

Both versions use the `PORT` environment variable (defaulting to 3000). Since they run in isolation, there is no port conflict.

---

## Build

No `tsconfig.json` changes required. TypeScript already compiles everything under `src/` to `dist/`, so `src/v2/` compiles naturally to `dist/v2/`. The `start:v2` script runs `dist/v2/server.js`.

---

## Tests

```
tests/
├── integration/
│   ├── routes.test.ts                    # existing v3.1 tests, unchanged
│   └── v2/
│       └── routes.test.ts                # v2 integration tests
└── unit/
    ├── country.service.test.ts           # existing v3.1 unit tests, unchanged
    └── v2/
        └── country.service.test.ts       # v2 unit tests
```

v2 integration tests import `src/v2/app.ts` and cover:
- All v2 routes including `/callingcode`
- v2 data shape (flat `name` string, array `currencies`, etc.)
- `?fields=` filtering
- 404 on unknown routes

`vitest.config.ts` picks up all `**/*.test.ts` files — no config changes needed. `npm test` runs both versions' tests.

---

## What Is Not Changing

- `src/app.ts`, `src/server.ts`, all existing v3.1 routes, services, types, and data — untouched
- `src/middleware/` — untouched, shared
- `tsconfig.json`, `vitest.config.ts` — untouched
- Existing tests — untouched

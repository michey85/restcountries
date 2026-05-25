# RESTCountries Clone — Design Spec

**Date:** 2026-05-25  
**Status:** Approved  
**Source project:** https://gitlab.com/restcountries/restcountries  

---

## Overview

A faithful Node.js/TypeScript/Express clone of the RESTCountries v3.1 API. Identical endpoint contract and response shapes to the original. Country data is loaded from a bundled JSON file at startup and held in memory for the lifetime of the process. No database. No Docker. Ships with unit and integration tests.

---

## Stack

| Concern | Choice |
|---------|--------|
| Runtime | Node.js 20+ |
| Language | TypeScript 5+ |
| Framework | Express 4 |
| Test runner | Vitest |
| HTTP test client | supertest |
| Dev server | tsx watch |
| Build | tsc |

---

## Project Structure

```
restcountries/
├── src/
│   ├── data/
│   │   └── countries.json          # fetched from original repo (v3.1/all.json)
│   ├── types/
│   │   └── country.ts              # Country interface + sub-interfaces
│   ├── services/
│   │   └── country.service.ts      # all search + filter logic; singleton export
│   ├── routes/
│   │   ├── index.ts                # mounts all sub-routers under /v3.1
│   │   ├── all.route.ts
│   │   ├── name.route.ts
│   │   ├── alpha.route.ts
│   │   ├── currency.route.ts
│   │   ├── demonym.route.ts
│   │   ├── lang.route.ts
│   │   ├── capital.route.ts
│   │   ├── region.route.ts
│   │   ├── subregion.route.ts
│   │   ├── translation.route.ts
│   │   └── independent.route.ts
│   ├── middleware/
│   │   ├── fieldFilter.ts          # intercepts res.json to trim ?fields= keys
│   │   └── errorHandler.ts         # 404 / 500 → standard error shape
│   ├── app.ts                      # Express app setup (no listen)
│   └── server.ts                   # binds to port and starts listening
├── tests/
│   ├── unit/
│   │   └── country.service.test.ts
│   └── integration/
│       └── routes.test.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## Data

### Source

Download `data/v3.1/all.json` from the restcountries GitLab repository and save it as `src/data/countries.json`. This file contains ~250 country objects.

### Loading

Imported as a module-level constant using a TypeScript `import`. No file I/O on requests. Data is held in memory for the process lifetime.

```ts
import countriesRaw from '../data/countries.json';
const countries: Country[] = countriesRaw as Country[];
```

---

## Types (`src/types/country.ts`)

A single `Country` interface covering all 35 v3.1 fields. Nested structures have their own sub-interfaces. Fields that are absent for some countries are typed as optional (`?`).

```ts
interface CountryName {
  common: string;
  official: string;
  nativeName?: Record<string, { official: string; common: string }>;
}

interface Currency {
  name: string;
  symbol: string;
}

interface Idd {
  root?: string;
  suffixes?: string[];
}

interface Car {
  signs?: string[];
  side: string;
}

interface CoatOfArms {
  png?: string;
  svg?: string;
}

interface Flags {
  png?: string;
  svg?: string;
  alt?: string;
}

interface Maps {
  googleMaps?: string;
  openStreetMaps?: string;
}

interface PostalCode {
  format?: string;
  regex?: string;
}

interface CapitalInfo {
  latlng?: [number, number];
}

export interface Country {
  name: CountryName;
  tld?: string[];
  cca2: string;
  ccn3?: string;
  cca3: string;
  cioc?: string;
  independent?: boolean;
  status: string;
  unMember: boolean;
  currencies?: Record<string, Currency>;
  idd: Idd;
  capital?: string[];
  altSpellings: string[];
  region: string;
  subregion?: string;
  languages?: Record<string, string>;
  translations: Record<string, { official: string; common: string }>;
  latlng: [number, number];
  landlocked: boolean;
  borders?: string[];
  area: number;
  demonyms?: Record<string, { f: string; m: string }>;
  flag: string;
  maps: Maps;
  population: number;
  gini?: Record<string, number>;
  fifa?: string;
  car: Car;
  timezones: string[];
  continents: string[];
  flags: Flags;
  coatOfArms: CoatOfArms;
  startOfWeek: string;
  capitalInfo: CapitalInfo;
  postalCode?: PostalCode;
}
```

---

## Service Layer (`src/services/country.service.ts`)

Plain class, instantiated once, exported as a singleton. Holds the countries array. All searches are case-insensitive. Methods return `Country[]` — empty array if nothing matches (never throws).

### Public API

```ts
class CountryService {
  getAll(): Country[]
  getByName(name: string, fullText?: boolean): Country[]
  getByCode(code: string): Country[]
  getByCodes(codes: string[]): Country[]
  getByCurrency(currency: string): Country[]
  getByDemonym(demonym: string): Country[]
  getByLanguage(lang: string): Country[]
  getByCapital(capital: string): Country[]
  getByRegion(region: string): Country[]
  getBySubregion(subregion: string): Country[]
  getByTranslation(translation: string): Country[]
  getByIndependent(status: boolean): Country[]
}

export default new CountryService();
```

### Search Semantics

| Method | Match logic |
|--------|-------------|
| `getByName` | Partial, case-insensitive on `name.common` and `name.official`. `fullText=true` requires exact match. |
| `getByCode` | Exact match across `cca2`, `cca3`, `ccn3`, `cioc`. |
| `getByCodes` | Runs `getByCode` for each code, deduplicates. |
| `getByCurrency` | Partial match on currency key or `currencies[key].name`. |
| `getByDemonym` | Partial match on `demonyms.eng.f` and `demonyms.eng.m`. |
| `getByLanguage` | Partial match on language key or language value in `languages`. |
| `getByCapital` | Partial, case-insensitive on each entry in `capital[]`. |
| `getByRegion` | Case-insensitive exact match on `region`. |
| `getBySubregion` | Case-insensitive exact match on `subregion`. |
| `getByTranslation` | Partial match on `translations[*].common`, `translations[*].official`, `name.common`, `name.official`. |
| `getByIndependent` | Exact match on `independent` boolean field. |

---

## Routes (`src/routes/`)

All routes are mounted under `/v3.1`. Route handlers are thin: parse params, call service, handle empty result (404), call `next()` on error.

### Endpoint Table

| Method | Path | Service call | Notes |
|--------|------|--------------|-------|
| GET | `/v3.1/all` | `getAll()` | `?fields=` supported |
| GET | `/v3.1/name/:name` | `getByName(name, fullText?)` | `?fullText=true` for exact match |
| GET | `/v3.1/alpha/:code` | `getByCode(code)` | |
| GET | `/v3.1/alpha` | `getByCodes(codes[])` | `?codes=us,gb,de` |
| GET | `/v3.1/currency/:currency` | `getByCurrency(currency)` | |
| GET | `/v3.1/demonym/:demonym` | `getByDemonym(demonym)` | |
| GET | `/v3.1/lang/:lang` | `getByLanguage(lang)` | |
| GET | `/v3.1/capital/:capital` | `getByCapital(capital)` | |
| GET | `/v3.1/region/:region` | `getByRegion(region)` | |
| GET | `/v3.1/subregion/:subregion` | `getBySubregion(subregion)` | |
| GET | `/v3.1/translation/:translation` | `getByTranslation(translation)` | |
| GET | `/v3.1/independent` | `getByIndependent(status)` | `?status=true\|false` |

### Handler Pattern

```ts
router.get('/:name', (req, res, next) => {
  const results = countryService.getByName(
    req.params.name,
    req.query.fullText === 'true'
  );
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});
```

---

## Middleware

### `fieldFilter.ts`

Wraps `res.json` to strip keys not in `?fields=` before sending the response. Applies to both arrays and single objects. Routes call `res.json(data)` normally — filtering is transparent.

```ts
// Pseudo-code
function fieldFilter(req, res, next) {
  if (!req.query.fields) return next();
  const fields = (req.query.fields as string).split(',').map(f => f.trim());
  const original = res.json.bind(res);
  res.json = (data) => {
    const filtered = Array.isArray(data)
      ? data.map(item => pick(item, fields))
      : pick(data, fields);
    return original(filtered);
  };
  next();
}
```

### `errorHandler.ts`

Catches errors passed via `next(err)` and unknown routes. Returns the standard error shape:

```json
{ "status": 404, "message": "Not Found" }
{ "status": 500, "message": "Internal Server Error" }
```

---

## App Setup

**`src/app.ts`** — creates and configures the Express app, attaches middleware and routes, exports the app. Does not call `listen()`.

**`src/server.ts`** — imports the app, calls `app.listen(port)`. Port defaults to `3000`, overridable via `PORT` env var.

This split allows `supertest` to import `app` directly without binding a port.

---

## Testing

### Unit Tests (`tests/unit/country.service.test.ts`)

Direct calls to `CountryService` methods — no HTTP. Key cases:

- `getAll()` returns ~250 countries
- `getByName('germany')` returns Germany (partial, case-insensitive)
- `getByName('Federal Republic of Germany', true)` returns exact match
- `getByName('zzz')` returns `[]`
- `getByCode('de')` matches by cca2
- `getByCode('DEU')` matches by cca3
- `getByCodes(['us', 'gb'])` returns two countries
- `getByRegion('europe')` returns all European countries
- `getByLanguage('german')` returns German-speaking countries
- `getByCurrency('eur')` returns Eurozone countries
- `getByIndependent(true)` returns independent countries

### Integration Tests (`tests/integration/routes.test.ts`)

`supertest` against the Express `app`. Key cases:

- `GET /v3.1/all` → 200, JSON array
- `GET /v3.1/name/germany` → 200, contains Germany
- `GET /v3.1/name/zzz` → 404 `{ status: 404, message: 'Not Found' }`
- `GET /v3.1/alpha/de` → 200, Germany
- `GET /v3.1/alpha?codes=us,gb` → 200, two countries
- `GET /v3.1/all?fields=name,capital` → 200, objects have only `name` and `capital` keys
- One smoke test per remaining route (currency, lang, region, subregion, demonym, capital, translation, independent)

---

## Package Scripts

```json
{
  "scripts": {
    "dev":        "tsx watch src/server.ts",
    "build":      "tsc",
    "start":      "node dist/server.js",
    "test":       "vitest run",
    "test:watch": "vitest"
  }
}
```

---

## Error Responses

All error responses follow this shape:

```json
{ "status": 404, "message": "Not Found" }
```

HTTP status code matches the `status` field.

---

## Out of Scope

- Docker / containerisation
- CI/CD pipeline
- v4 API fields (calling codes, GDP, HDI, holidays, anthem, etc.)
- Authentication or rate limiting
- Pagination

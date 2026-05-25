# RESTCountries API — Node.js/TypeScript Clone

A faithful clone of the [RESTCountries v3.1 API](https://restcountries.com), built with Node.js, TypeScript, and Express. All 250 country objects are bundled and served from memory — no database required.

## Requirements

- Node.js 20+
- npm 9+

## Getting Started

```bash
npm install
npm run dev
```

The server starts at `http://localhost:3000`.

Set a custom port with the `PORT` environment variable:

```bash
PORT=8080 npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload (`tsx watch`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled production build |
| `npm test` | Run all tests (unit + integration) |
| `npm run test:watch` | Run tests in watch mode |

## API Reference

All endpoints are under `/v3.1`. Every endpoint supports the `?fields=` query parameter to limit which fields are returned.

### Get all countries

```
GET /v3.1/all
GET /v3.1/all?fields=name,capital,region
```

### Search by name

```
GET /v3.1/name/{name}
GET /v3.1/name/germany
GET /v3.1/name/Germany?fullText=true
```

Partial, case-insensitive match on common and official name. Add `?fullText=true` for exact match.

### Search by country code

```
GET /v3.1/alpha/{code}
GET /v3.1/alpha/de
GET /v3.1/alpha/DEU
GET /v3.1/alpha/276
```

Accepts `cca2`, `cca3`, `ccn3`, or `cioc` codes.

### Search by multiple codes

```
GET /v3.1/alpha?codes={code},{code},...
GET /v3.1/alpha?codes=us,gb,de
```

### Search by currency

```
GET /v3.1/currency/{currency}
GET /v3.1/currency/eur
GET /v3.1/currency/dollar
```

Matches currency code (exact) or currency name (partial).

### Search by demonym

```
GET /v3.1/demonym/{demonym}
GET /v3.1/demonym/german
```

Partial, case-insensitive match on English demonyms.

### Search by language

```
GET /v3.1/lang/{language}
GET /v3.1/lang/arabic
GET /v3.1/lang/deu
```

Matches ISO language code (exact) or language name (partial).

### Search by capital city

```
GET /v3.1/capital/{capital}
GET /v3.1/capital/berlin
GET /v3.1/capital/par
```

Partial, case-insensitive match.

### Search by region

```
GET /v3.1/region/{region}
GET /v3.1/region/europe
GET /v3.1/region/asia
```

Available regions: `Africa`, `Americas`, `Antarctic`, `Asia`, `Europe`, `Oceania`.

### Search by subregion

```
GET /v3.1/subregion/{subregion}
GET /v3.1/subregion/western europe
GET /v3.1/subregion/southeast%20asia
```

### Search by translation

```
GET /v3.1/translation/{translation}
GET /v3.1/translation/deutschland
GET /v3.1/translation/alemania
```

Partial match across all translation objects (all languages).

### Filter by independence status

```
GET /v3.1/independent?status=true
GET /v3.1/independent?status=false
```

Only accepts `true` or `false`.

## Field Filtering

All endpoints accept a `?fields=` parameter to return only specific fields:

```
GET /v3.1/all?fields=name,capital,region,population
GET /v3.1/name/germany?fields=name,currencies,languages
```

## Response Format

**Success** — returns a JSON array of country objects:

```json
[
  {
    "name": {
      "common": "Germany",
      "official": "Federal Republic of Germany",
      "nativeName": { "deu": { "official": "Bundesrepublik Deutschland", "common": "Deutschland" } }
    },
    "cca2": "DE",
    "cca3": "DEU",
    "region": "Europe",
    "subregion": "Western Europe",
    "capital": ["Berlin"],
    "population": 83240525,
    ...
  }
]
```

**Error** — returns a JSON error object:

```json
{ "status": 404, "message": "Not Found" }
{ "status": 400, "message": "Bad Request" }
```

## Country Fields

Each country object contains up to 35 fields:

`name` · `tld` · `cca2` · `ccn3` · `cca3` · `cioc` · `independent` · `status` · `unMember` · `currencies` · `idd` · `capital` · `altSpellings` · `region` · `subregion` · `languages` · `translations` · `latlng` · `landlocked` · `borders` · `area` · `demonyms` · `flag` · `maps` · `population` · `gini` · `fifa` · `car` · `timezones` · `continents` · `flags` · `coatOfArms` · `startOfWeek` · `capitalInfo` · `postalCode`

## Project Structure

```
src/
├── data/
│   └── countries.json        # 250 country objects (v3.1)
├── types/
│   └── country.ts            # TypeScript interfaces
├── services/
│   └── country.service.ts    # Search logic (singleton)
├── middleware/
│   ├── fieldFilter.ts        # ?fields= query param handling
│   └── errorHandler.ts       # 404 / 500 responses
├── routes/
│   ├── index.ts              # Route registry
│   ├── all.route.ts
│   ├── name.route.ts
│   ├── alpha.route.ts
│   ├── currency.route.ts
│   ├── demonym.route.ts
│   ├── lang.route.ts
│   ├── capital.route.ts
│   ├── region.route.ts
│   ├── subregion.route.ts
│   ├── translation.route.ts
│   └── independent.route.ts
├── app.ts                    # Express app (no listen)
└── server.ts                 # HTTP server entry point
tests/
├── unit/
│   └── country.service.test.ts
└── integration/
    └── routes.test.ts
```

## Data Source

Country data is sourced from the [restcountries GitLab repository](https://gitlab.com/restcountries/restcountries) (v3.1 dataset), licensed under [Mozilla Public License 2.0](https://www.mozilla.org/en-US/MPL/2.0/).

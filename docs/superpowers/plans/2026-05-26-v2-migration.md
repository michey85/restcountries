# RESTCountries v2 Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a faithful RESTCountries v2 API implementation that runs in isolation via `npm run dev:v2`, alongside the unchanged v3.1 implementation.

**Architecture:** New v2-specific code lives entirely under `src/v2/` (types, service, routes, app, server). Shared middleware (`fieldFilter`, `errorHandler`) is imported from the existing `src/middleware/`. The existing `src/` v3.1 code is untouched. Both versions use the same `PORT` env var (defaulting to 3000) and are never run simultaneously.

**Tech Stack:** Node.js 20+, TypeScript 5, Express 4, tsx (dev), Vitest + Supertest (tests)

---

## File Map

**Create:**
- `src/v2/data/countries-v2.json` — v2 country dataset (downloaded from restcountries GitLab)
- `src/v2/types/country.ts` — v2 TypeScript interfaces
- `src/v2/services/country.service.ts` — v2 search service (singleton)
- `src/v2/routes/index.ts` — route registry
- `src/v2/routes/all.route.ts`
- `src/v2/routes/name.route.ts`
- `src/v2/routes/alpha.route.ts`
- `src/v2/routes/currency.route.ts`
- `src/v2/routes/lang.route.ts`
- `src/v2/routes/capital.route.ts`
- `src/v2/routes/region.route.ts`
- `src/v2/routes/subregion.route.ts`
- `src/v2/routes/callingcode.route.ts`
- `src/v2/app.ts` — Express app mounting `/v2` routes
- `src/v2/server.ts` — HTTP entry point
- `tests/unit/v2/country.service.test.ts`
- `tests/integration/v2/routes.test.ts`

**Modify:**
- `package.json` — add `dev:v2`, `dev:v3.1`, `start:v2`, `start:v3.1` scripts

**Leave untouched:** all existing `src/` files, `src/middleware/`, `tsconfig.json`, `vitest.config.ts`, existing tests.

---

## Task 1: Download v2 Data

**Files:**
- Create: `src/v2/data/countries-v2.json`

- [ ] **Step 1: Create the data directory**

```bash
mkdir -p src/v2/data
```

- [ ] **Step 2: Download the v2 dataset from restcountries GitLab**

```bash
curl -L "https://gitlab.com/restcountries/restcountries/-/raw/master/src/main/resources/countriesV2.json" \
  -o src/v2/data/countries-v2.json
```

Expected: a `countries-v2.json` file appears in `src/v2/data/`.

- [ ] **Step 3: Verify the file is valid JSON and has the v2 shape**

```bash
node -e "
const d = require('./src/v2/data/countries-v2.json');
console.log('Count:', d.length);
const de = d.find(c => c.alpha2Code === 'DE');
console.log('Germany name (string):', typeof de.name, de.name);
console.log('Germany capital (string):', typeof de.capital, de.capital);
console.log('Germany currencies (array):', Array.isArray(de.currencies), de.currencies[0]);
console.log('Germany callingCodes:', de.callingCodes);
"
```

Expected output (exact values may vary):
```
Count: 250
Germany name (string): string Germany
Germany capital (string): string Berlin
Germany currencies (array): true { code: 'EUR', name: 'Euro', symbol: '€' }
Germany callingCodes: [ '49' ]
```

- [ ] **Step 4: Commit**

```bash
git add src/v2/data/countries-v2.json
git commit -m "data: add restcountries v2 dataset"
```

---

## Task 2: v2 TypeScript Types

**Files:**
- Create: `src/v2/types/country.ts`

- [ ] **Step 1: Create the types directory**

```bash
mkdir -p src/v2/types
```

- [ ] **Step 2: Write `src/v2/types/country.ts`**

```typescript
export interface CountryV2Currency {
  code: string;
  name: string;
  symbol: string;
}

export interface CountryV2Language {
  iso639_1?: string;
  iso639_2: string;
  name: string;
  nativeName?: string;
}

export interface CountryV2RegionalBloc {
  acronym: string;
  name: string;
  otherAcronyms?: string[];
  otherNames?: string[];
}

export interface CountryV2 {
  name: string;
  topLevelDomain?: string[];
  alpha2Code: string;
  alpha3Code: string;
  callingCodes: string[];
  capital?: string;
  altSpellings: string[];
  region: string;
  subregion?: string;
  population: number;
  latlng?: [number, number];
  demonym?: string;
  area?: number;
  gini?: number;
  timezones: string[];
  borders?: string[];
  nativeName?: string;
  numericCode?: string;
  currencies?: CountryV2Currency[];
  languages: CountryV2Language[];
  translations: Record<string, string>;
  flag?: string;
  regionalBlocs?: CountryV2RegionalBloc[];
  cioc?: string;
}
```

- [ ] **Step 3: Verify TypeScript compiles cleanly**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/v2/types/country.ts
git commit -m "feat(v2): add v2 TypeScript types"
```

---

## Task 3: v2 CountryService (TDD)

**Files:**
- Create: `src/v2/services/country.service.ts`
- Test: `tests/unit/v2/country.service.test.ts`

- [ ] **Step 1: Create directories**

```bash
mkdir -p src/v2/services tests/unit/v2
```

- [ ] **Step 2: Write the failing unit tests**

Create `tests/unit/v2/country.service.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import service from '../../../src/v2/services/country.service';

describe('CountryV2Service.getAll', () => {
  it('returns a non-empty array', () => {
    const result = service.getAll();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(200);
  });
});

describe('CountryV2Service.getByName', () => {
  it('finds Germany by partial lowercase name', () => {
    const result = service.getByName('germany');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown name', () => {
    expect(service.getByName('zzznomatch')).toHaveLength(0);
  });

  it('fullText=true requires exact match', () => {
    const result = service.getByName('Germany', true);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Germany');
  });

  it('partial match without fullText', () => {
    const result = service.getByName('Germ');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCode', () => {
  it('finds Germany by alpha2Code "DE"', () => {
    expect(service.getByCode('DE')[0].name).toBe('Germany');
  });

  it('finds Germany by alpha3Code "DEU"', () => {
    expect(service.getByCode('DEU')[0].name).toBe('Germany');
  });

  it('is case-insensitive', () => {
    expect(service.getByCode('de')[0].name).toBe('Germany');
  });

  it('returns empty array for unknown code', () => {
    expect(service.getByCode('ZZZ')).toHaveLength(0);
  });
});

describe('CountryV2Service.getByCodes', () => {
  it('returns multiple countries', () => {
    const result = service.getByCodes(['US', 'GB']);
    const names = result.map(c => c.name);
    expect(names).toContain('United States');
    expect(names).toContain('United Kingdom');
  });

  it('deduplicates when the same code appears twice', () => {
    const result = service.getByCodes(['DE', 'DE']);
    expect(result.filter(c => c.name === 'Germany')).toHaveLength(1);
  });
});

describe('CountryV2Service.getByCurrency', () => {
  it('finds Eurozone countries by code EUR', () => {
    const result = service.getByCurrency('EUR');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds countries by partial currency name "euro"', () => {
    const result = service.getByCurrency('euro');
    expect(result.some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown currency', () => {
    expect(service.getByCurrency('ZZZNOTREAL')).toHaveLength(0);
  });
});

describe('CountryV2Service.getByLanguage', () => {
  it('finds Germany by iso639_2 "deu"', () => {
    expect(service.getByLanguage('deu').some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds Germany by iso639_1 "de"', () => {
    expect(service.getByLanguage('de').some(c => c.name === 'Germany')).toBe(true);
  });

  it('finds Germany by language name "German"', () => {
    expect(service.getByLanguage('German').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCapital', () => {
  it('finds Germany by exact capital "Berlin"', () => {
    expect(service.getByCapital('Berlin')[0].name).toBe('Germany');
  });

  it('partial match on capital', () => {
    expect(service.getByCapital('berl').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByRegion', () => {
  it('returns European countries', () => {
    expect(service.getByRegion('Europe').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getBySubregion', () => {
  it('returns Western European countries', () => {
    expect(service.getBySubregion('Western Europe').some(c => c.name === 'Germany')).toBe(true);
  });
});

describe('CountryV2Service.getByCallingCode', () => {
  it('finds Germany by calling code "49"', () => {
    expect(service.getByCallingCode('49').some(c => c.name === 'Germany')).toBe(true);
  });

  it('returns empty array for unknown calling code', () => {
    expect(service.getByCallingCode('9999')).toHaveLength(0);
  });
});
```

- [ ] **Step 3: Run tests — expect them to fail (module not found)**

```bash
npx vitest run tests/unit/v2/country.service.test.ts
```

Expected: FAIL — `Cannot find module '../../../src/v2/services/country.service'`

- [ ] **Step 4: Write `src/v2/services/country.service.ts`**

```typescript
import countriesRaw from '../data/countries-v2.json';
import { CountryV2 } from '../types/country';

const countries: CountryV2[] = countriesRaw as unknown as CountryV2[];

class CountryV2Service {
  getAll(): CountryV2[] {
    return countries;
  }

  getByName(name: string, fullText = false): CountryV2[] {
    const lower = name.toLowerCase();
    return countries.filter(c => {
      const n = c.name.toLowerCase();
      return fullText ? n === lower : n.includes(lower);
    });
  }

  getByCode(code: string): CountryV2[] {
    const upper = code.toUpperCase();
    return countries.filter(
      c =>
        c.alpha2Code.toUpperCase() === upper ||
        c.alpha3Code.toUpperCase() === upper
    );
  }

  getByCodes(codes: string[]): CountryV2[] {
    const results: CountryV2[] = [];
    const seen = new Set<string>();
    for (const code of codes) {
      for (const country of this.getByCode(code)) {
        if (!seen.has(country.alpha3Code)) {
          seen.add(country.alpha3Code);
          results.push(country);
        }
      }
    }
    return results;
  }

  getByCurrency(currency: string): CountryV2[] {
    const lower = currency.toLowerCase();
    return countries.filter(c => {
      if (!c.currencies) return false;
      return c.currencies.some(
        cur =>
          cur.code.toLowerCase() === lower ||
          cur.name.toLowerCase().includes(lower)
      );
    });
  }

  getByLanguage(lang: string): CountryV2[] {
    const lower = lang.toLowerCase();
    return countries.filter(c =>
      c.languages.some(
        l =>
          (l.iso639_1 ?? '').toLowerCase() === lower ||
          l.iso639_2.toLowerCase() === lower ||
          l.name.toLowerCase().includes(lower)
      )
    );
  }

  getByCapital(capital: string): CountryV2[] {
    const lower = capital.toLowerCase();
    return countries.filter(c => c.capital?.toLowerCase().includes(lower) ?? false);
  }

  getByRegion(region: string): CountryV2[] {
    const lower = region.toLowerCase();
    return countries.filter(c => c.region.toLowerCase() === lower);
  }

  getBySubregion(subregion: string): CountryV2[] {
    const lower = subregion.toLowerCase();
    return countries.filter(c => c.subregion?.toLowerCase() === lower);
  }

  getByCallingCode(callingCode: string): CountryV2[] {
    return countries.filter(c => c.callingCodes.includes(callingCode));
  }
}

export default new CountryV2Service();
```

- [ ] **Step 5: Run tests — expect them to pass**

```bash
npx vitest run tests/unit/v2/country.service.test.ts
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/v2/services/country.service.ts tests/unit/v2/country.service.test.ts
git commit -m "feat(v2): add CountryV2Service with unit tests"
```

---

## Task 4: v2 App Skeleton + `/all` Route (TDD)

**Files:**
- Create: `src/v2/routes/index.ts`, `src/v2/routes/all.route.ts`, `src/v2/app.ts`, `src/v2/server.ts`
- Test: `tests/integration/v2/routes.test.ts` (first two describe blocks only)

- [ ] **Step 1: Create directories**

```bash
mkdir -p src/v2/routes tests/integration/v2
```

- [ ] **Step 2: Write the failing integration tests for `/all`**

Create `tests/integration/v2/routes.test.ts` with just the `/all` describe block for now — more blocks will be added in later tasks:

```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../../src/v2/app';

describe('GET /v2/all', () => {
  it('returns 200 and a non-empty array', async () => {
    const res = await request(app).get('/v2/all');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(200);
  });

  it('v2 country has flat name string (not an object)', async () => {
    const res = await request(app).get('/v2/all');
    expect(typeof res.body[0].name).toBe('string');
  });

  it('?fields= filters response keys', async () => {
    const res = await request(app).get('/v2/all?fields=name,capital');
    expect(res.status).toBe(200);
    const first = res.body[0];
    expect(Object.keys(first).some(k => k !== 'name' && k !== 'capital')).toBe(false);
  });
});

describe('v2 does not serve v3.1 routes', () => {
  it('returns 404 for /v3.1/all on the v2 app', async () => {
    const res = await request(app).get('/v3.1/all');
    expect(res.status).toBe(404);
  });
});
```

- [ ] **Step 3: Run tests — expect them to fail (module not found)**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: FAIL — `Cannot find module '../../../src/v2/app'`

- [ ] **Step 4: Write `src/v2/routes/all.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/', (_req, res) => {
  res.json(countryService.getAll());
});

export default router;
```

- [ ] **Step 5: Write `src/v2/routes/index.ts`**

```typescript
import { Router } from 'express';
import allRouter from './all.route';

const router = Router();

router.use('/all', allRouter);

export default router;
```

- [ ] **Step 6: Write `src/v2/app.ts`**

```typescript
import express from 'express';
import { fieldFilter } from '../middleware/fieldFilter';
import { notFound, errorHandler } from '../middleware/errorHandler';
import routes from './routes/index';

const app = express();

app.use(express.json());
app.use(fieldFilter);
app.use('/v2', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
```

- [ ] **Step 7: Write `src/v2/server.ts`**

```typescript
import app from './app';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.listen(PORT, () => {
  console.log(`RESTCountries API v2 running on http://localhost:${PORT}/v2`);
});
```

- [ ] **Step 8: Run integration tests — expect them to pass**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: all tests PASS.

- [ ] **Step 9: Commit**

```bash
git add src/v2/routes/all.route.ts src/v2/routes/index.ts src/v2/app.ts src/v2/server.ts tests/integration/v2/routes.test.ts
git commit -m "feat(v2): add v2 app skeleton and /all route"
```

---

## Task 5: `/name` and `/alpha` Routes (TDD)

**Files:**
- Create: `src/v2/routes/name.route.ts`, `src/v2/routes/alpha.route.ts`
- Modify: `src/v2/routes/index.ts`, `tests/integration/v2/routes.test.ts`

- [ ] **Step 1: Append `/name` and `/alpha` describe blocks to `tests/integration/v2/routes.test.ts`**

Add these blocks at the end of the file:

```typescript
describe('GET /v2/name/:name', () => {
  it('finds Germany by partial name', async () => {
    const res = await request(app).get('/v2/name/germany');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Germany');
  });

  it('returns 404 for unknown name', async () => {
    const res = await request(app).get('/v2/name/zzznomatch');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ status: 404, message: 'Not Found' });
  });

  it('?fullText=true does exact match', async () => {
    const res = await request(app).get('/v2/name/Germany?fullText=true');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Germany');
  });
});

describe('GET /v2/alpha/:code', () => {
  it('finds Germany by alpha2Code "de"', async () => {
    const res = await request(app).get('/v2/alpha/de');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Germany');
  });

  it('finds Germany by alpha3Code "DEU"', async () => {
    const res = await request(app).get('/v2/alpha/DEU');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Germany');
  });

  it('returns 404 for unknown code', async () => {
    const res = await request(app).get('/v2/alpha/ZZZ');
    expect(res.status).toBe(404);
  });
});

describe('GET /v2/alpha?codes=', () => {
  it('returns multiple countries by semicolon-separated codes', async () => {
    const res = await request(app).get('/v2/alpha?codes=US;GB');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    const names = res.body.map((c: { name: string }) => c.name);
    expect(names).toContain('United States');
    expect(names).toContain('United Kingdom');
  });

  it('returns 400 when codes param is missing', async () => {
    const res = await request(app).get('/v2/alpha');
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: Run tests — expect new describe blocks to fail (404)**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: existing tests PASS, new `/name` and `/alpha` tests FAIL with 404.

- [ ] **Step 3: Write `src/v2/routes/name.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:name', (req, res, next) => {
  const fullText = req.query.fullText === 'true';
  const results = countryService.getByName(req.params.name, fullText);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 4: Write `src/v2/routes/alpha.route.ts`**

Note: v2 uses semicolons (`;`) as the separator for the `codes` query param.

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

// GET /alpha?codes=US;CA;DE  (v2 uses semicolons)
router.get('/', (req, res, next) => {
  const raw = req.query.codes;
  if (!raw || typeof raw !== 'string') return next({ status: 400, message: 'Bad Request' });
  const codes = raw.split(';').map(c => c.trim()).filter(Boolean);
  const results = countryService.getByCodes(codes);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

// GET /alpha/:code
router.get('/:code', (req, res, next) => {
  const results = countryService.getByCode(req.params.code);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 5: Register the new routes in `src/v2/routes/index.ts`**

Replace the entire file:

```typescript
import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);

export default router;
```

- [ ] **Step 6: Run tests — expect all to pass**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: all tests PASS.

- [ ] **Step 7: Commit**

```bash
git add src/v2/routes/name.route.ts src/v2/routes/alpha.route.ts src/v2/routes/index.ts tests/integration/v2/routes.test.ts
git commit -m "feat(v2): add /name and /alpha routes"
```

---

## Task 6: `/currency`, `/lang`, and `/capital` Routes (TDD)

**Files:**
- Create: `src/v2/routes/currency.route.ts`, `src/v2/routes/lang.route.ts`, `src/v2/routes/capital.route.ts`
- Modify: `src/v2/routes/index.ts`, `tests/integration/v2/routes.test.ts`

- [ ] **Step 1: Append describe blocks to `tests/integration/v2/routes.test.ts`**

```typescript
describe('GET /v2/currency/:currency', () => {
  it('finds Eurozone countries by code EUR', async () => {
    const res = await request(app).get('/v2/currency/eur');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('v2 currencies field is an array', async () => {
    const res = await request(app).get('/v2/currency/eur');
    expect(Array.isArray(res.body[0].currencies)).toBe(true);
    expect(res.body[0].currencies[0]).toHaveProperty('code');
    expect(res.body[0].currencies[0]).toHaveProperty('name');
    expect(res.body[0].currencies[0]).toHaveProperty('symbol');
  });

  it('returns 404 for unknown currency', async () => {
    const res = await request(app).get('/v2/currency/ZZZNOTREAL');
    expect(res.status).toBe(404);
  });
});

describe('GET /v2/lang/:language', () => {
  it('finds Germany by iso639_2 "deu"', async () => {
    const res = await request(app).get('/v2/lang/deu');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('finds Germany by iso639_1 "de"', async () => {
    const res = await request(app).get('/v2/lang/de');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('returns 404 for unknown language', async () => {
    const res = await request(app).get('/v2/lang/zzznolang');
    expect(res.status).toBe(404);
  });
});

describe('GET /v2/capital/:capital', () => {
  it('finds Germany by capital "berlin"', async () => {
    const res = await request(app).get('/v2/capital/berlin');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Germany');
  });

  it('v2 capital is a plain string', async () => {
    const res = await request(app).get('/v2/capital/berlin');
    expect(typeof res.body[0].capital).toBe('string');
  });

  it('returns 404 for unknown capital', async () => {
    const res = await request(app).get('/v2/capital/zzznomatch');
    expect(res.status).toBe(404);
  });
});
```

- [ ] **Step 2: Run tests — expect new blocks to fail (404)**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: existing tests PASS, new tests FAIL with 404.

- [ ] **Step 3: Write `src/v2/routes/currency.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:currency', (req, res, next) => {
  const results = countryService.getByCurrency(req.params.currency);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 4: Write `src/v2/routes/lang.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:language', (req, res, next) => {
  const results = countryService.getByLanguage(req.params.language);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 5: Write `src/v2/routes/capital.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:capital', (req, res, next) => {
  const results = countryService.getByCapital(req.params.capital);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 6: Register the new routes in `src/v2/routes/index.ts`**

Replace the entire file:

```typescript
import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';
import currencyRouter from './currency.route';
import langRouter from './lang.route';
import capitalRouter from './capital.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);
router.use('/currency', currencyRouter);
router.use('/lang', langRouter);
router.use('/capital', capitalRouter);

export default router;
```

- [ ] **Step 7: Run tests — expect all to pass**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: all tests PASS.

- [ ] **Step 8: Commit**

```bash
git add src/v2/routes/currency.route.ts src/v2/routes/lang.route.ts src/v2/routes/capital.route.ts src/v2/routes/index.ts tests/integration/v2/routes.test.ts
git commit -m "feat(v2): add /currency, /lang, and /capital routes"
```

---

## Task 7: `/region`, `/subregion`, and `/callingcode` Routes (TDD)

**Files:**
- Create: `src/v2/routes/region.route.ts`, `src/v2/routes/subregion.route.ts`, `src/v2/routes/callingcode.route.ts`
- Modify: `src/v2/routes/index.ts`, `tests/integration/v2/routes.test.ts`

- [ ] **Step 1: Append describe blocks to `tests/integration/v2/routes.test.ts`**

```typescript
describe('GET /v2/region/:region', () => {
  it('returns European countries', async () => {
    const res = await request(app).get('/v2/region/europe');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('returns 404 for unknown region', async () => {
    const res = await request(app).get('/v2/region/zzznoregion');
    expect(res.status).toBe(404);
  });
});

describe('GET /v2/subregion/:subregion', () => {
  it('returns Western European countries', async () => {
    const res = await request(app).get('/v2/subregion/western%20europe');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('returns 404 for unknown subregion', async () => {
    const res = await request(app).get('/v2/subregion/zzznosubregion');
    expect(res.status).toBe(404);
  });
});

describe('GET /v2/callingcode/:callingcode', () => {
  it('finds Germany by calling code 49', async () => {
    const res = await request(app).get('/v2/callingcode/49');
    expect(res.status).toBe(200);
    expect(res.body.some((c: { name: string }) => c.name === 'Germany')).toBe(true);
  });

  it('v2 callingCodes field is an array of strings', async () => {
    const res = await request(app).get('/v2/callingcode/49');
    expect(Array.isArray(res.body[0].callingCodes)).toBe(true);
    expect(typeof res.body[0].callingCodes[0]).toBe('string');
  });

  it('returns 404 for unknown calling code', async () => {
    const res = await request(app).get('/v2/callingcode/9999');
    expect(res.status).toBe(404);
  });
});
```

- [ ] **Step 2: Run tests — expect new blocks to fail (404)**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: existing tests PASS, new tests FAIL with 404.

- [ ] **Step 3: Write `src/v2/routes/region.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:region', (req, res, next) => {
  const results = countryService.getByRegion(req.params.region);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 4: Write `src/v2/routes/subregion.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:subregion', (req, res, next) => {
  const results = countryService.getBySubregion(req.params.subregion);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 5: Write `src/v2/routes/callingcode.route.ts`**

```typescript
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:callingcode', (req, res, next) => {
  const results = countryService.getByCallingCode(req.params.callingcode);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 6: Register all remaining routes in `src/v2/routes/index.ts`**

Replace the entire file with the final version:

```typescript
import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';
import currencyRouter from './currency.route';
import langRouter from './lang.route';
import capitalRouter from './capital.route';
import regionRouter from './region.route';
import subregionRouter from './subregion.route';
import callingcodeRouter from './callingcode.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);
router.use('/currency', currencyRouter);
router.use('/lang', langRouter);
router.use('/capital', capitalRouter);
router.use('/region', regionRouter);
router.use('/subregion', subregionRouter);
router.use('/callingcode', callingcodeRouter);

export default router;
```

- [ ] **Step 7: Run tests — expect all to pass**

```bash
npx vitest run tests/integration/v2/routes.test.ts
```

Expected: all tests PASS.

- [ ] **Step 8: Commit**

```bash
git add src/v2/routes/region.route.ts src/v2/routes/subregion.route.ts src/v2/routes/callingcode.route.ts src/v2/routes/index.ts tests/integration/v2/routes.test.ts
git commit -m "feat(v2): add /region, /subregion, and /callingcode routes"
```

---

## Task 8: npm Scripts + Full Build Verification

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Update `package.json` scripts**

Replace the `"scripts"` block in `package.json` with:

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

- [ ] **Step 2: Run the full test suite**

```bash
npm test
```

Expected: all tests pass (unit + integration for both v2 and v3.1).

- [ ] **Step 3: Run the TypeScript build**

```bash
npm run build
```

Expected: no errors. `dist/v2/server.js` should exist after the build.

```bash
ls dist/v2/server.js
```

Expected: file exists.

- [ ] **Step 4: Smoke-test `start:v2` (optional manual check)**

```bash
npm run build && node dist/v2/server.js &
sleep 1
curl -s http://localhost:3000/v2/name/germany | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log(d[0].name, typeof d[0].name)"
kill %1
```

Expected output: `Germany string`

- [ ] **Step 5: Commit**

```bash
git add package.json
git commit -m "feat(v2): add dev:v2, dev:v3.1, start:v2, start:v3.1 npm scripts"
```

# RESTCountries Clone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a faithful Node.js/TypeScript/Express clone of the RESTCountries v3.1 API with identical endpoints, response shapes, and ~250 bundled country objects.

**Architecture:** A `CountryService` singleton holds all country data in memory (loaded from `src/data/countries.json` at module import time). Thin Express route handlers call service methods and pass results through a `fieldFilter` middleware that transparently strips `?fields=` keys before `res.json` sends the response.

**Tech Stack:** Node.js 20+, TypeScript 5+, Express 4, Vitest, supertest, tsx (dev), tsc (build)

---

## File Map

| File | Responsibility |
|------|---------------|
| `package.json` | Dependencies and npm scripts |
| `tsconfig.json` | TypeScript compiler options |
| `vitest.config.ts` | Vitest test runner config |
| `.gitignore` | Ignore node_modules, dist |
| `src/data/countries.json` | ~250 country objects, fetched from restcountries GitLab |
| `src/types/country.ts` | `Country` interface and sub-interfaces |
| `src/services/country.service.ts` | All search logic; exports singleton |
| `src/middleware/fieldFilter.ts` | Wraps `res.json` to apply `?fields=` filtering |
| `src/middleware/errorHandler.ts` | 404 / 500 error shape |
| `src/app.ts` | Express app wiring (no `listen`) |
| `src/server.ts` | Calls `app.listen(PORT)` |
| `src/routes/index.ts` | Mounts all sub-routers under `/v3.1` |
| `src/routes/all.route.ts` | `GET /all` |
| `src/routes/name.route.ts` | `GET /name/:name` |
| `src/routes/alpha.route.ts` | `GET /alpha/:code` and `GET /alpha?codes=` |
| `src/routes/currency.route.ts` | `GET /currency/:currency` |
| `src/routes/demonym.route.ts` | `GET /demonym/:demonym` |
| `src/routes/lang.route.ts` | `GET /lang/:lang` |
| `src/routes/capital.route.ts` | `GET /capital/:capital` |
| `src/routes/region.route.ts` | `GET /region/:region` |
| `src/routes/subregion.route.ts` | `GET /subregion/:subregion` |
| `src/routes/translation.route.ts` | `GET /translation/:translation` |
| `src/routes/independent.route.ts` | `GET /independent?status=` |
| `tests/unit/country.service.test.ts` | Unit tests for `CountryService` |
| `tests/integration/routes.test.ts` | HTTP-level tests via supertest |

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```
node_modules/
dist/
*.js.map
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "restcountries",
  "version": "1.0.0",
  "description": "Faithful Node.js/TypeScript/Express clone of RESTCountries v3.1",
  "main": "dist/server.js",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "express": "^4.18.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.0.0",
    "@types/supertest": "^6.0.2",
    "supertest": "^6.3.3",
    "tsx": "^4.7.0",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
```

- [ ] **Step 5: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts .gitignore
git commit -m "chore: project scaffolding"
```

---

## Task 2: Download Country Data

**Files:**
- Create: `src/data/countries.json`

- [ ] **Step 1: Create the data directory**

```bash
mkdir -p src/data
```

- [ ] **Step 2: Download the country data from the restcountries GitLab repo**

```bash
curl -L \
  "https://gitlab.com/restcountries/restcountries/-/raw/master/src/main/resources/countriesV3.1.json" \
  -o src/data/countries.json
```

Expected: `src/data/countries.json` created. Verify it contains a JSON array:

```bash
node -e "const d = require('./src/data/countries.json'); console.log('Countries:', d.length)"
```

Expected output: `Countries: 250` (or close to 250).

If the GitLab URL returns a 404, use this fallback (fetches all fields from the live API):

```bash
curl -G "https://restcountries.com/v3.1/all" \
  --data-urlencode "fields=name,tld,cca2,ccn3,cca3,cioc,independent,status,unMember,currencies,idd,capital,altSpellings,region,subregion,languages,translations,latlng,landlocked,borders,area,demonyms,flag,maps,population,gini,fifa,car,timezones,continents,flags,coatOfArms,startOfWeek,capitalInfo,postalCode" \
  -o src/data/countries.json
```

- [ ] **Step 3: Commit**

```bash
git add src/data/countries.json
git commit -m "data: add v3.1 country dataset"
```

---

## Task 3: Country Types

**Files:**
- Create: `src/types/country.ts`

- [ ] **Step 1: Create `src/types/country.ts`**

```ts
export interface CountryName {
  common: string;
  official: string;
  nativeName?: Record<string, { official: string; common: string }>;
}

export interface Currency {
  name: string;
  symbol: string;
}

export interface Idd {
  root?: string;
  suffixes?: string[];
}

export interface Car {
  signs?: string[];
  side: string;
}

export interface CoatOfArms {
  png?: string;
  svg?: string;
}

export interface Flags {
  png?: string;
  svg?: string;
  alt?: string;
}

export interface Maps {
  googleMaps?: string;
  openStreetMaps?: string;
}

export interface PostalCode {
  format?: string;
  regex?: string;
}

export interface CapitalInfo {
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

- [ ] **Step 2: Verify types compile cleanly**

```bash
npx tsc --noEmit
```

Expected: no output (no errors).

- [ ] **Step 3: Commit**

```bash
git add src/types/country.ts
git commit -m "feat: add Country type definitions"
```

---

## Task 4: CountryService — Core Methods (TDD)

**Files:**
- Create: `src/services/country.service.ts`
- Create: `tests/unit/country.service.test.ts`

- [ ] **Step 1: Write the failing unit tests for core methods**

Create `tests/unit/country.service.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import countryService from '../../src/services/country.service';

describe('CountryService', () => {
  describe('getAll', () => {
    it('returns all countries (at least 200)', () => {
      const result = countryService.getAll();
      expect(result.length).toBeGreaterThanOrEqual(200);
    });

    it('each entry has required fields', () => {
      const result = countryService.getAll();
      for (const c of result) {
        expect(c).toHaveProperty('name');
        expect(c).toHaveProperty('cca2');
        expect(c).toHaveProperty('cca3');
        expect(c).toHaveProperty('region');
      }
    });
  });

  describe('getByName', () => {
    it('partial match is case-insensitive', () => {
      const result = countryService.getByName('germany');
      expect(result.length).toBeGreaterThan(0);
      expect(result[0].name.common).toBe('Germany');
    });

    it('partial match works on official name', () => {
      const result = countryService.getByName('federal republic of germany');
      expect(result.length).toBeGreaterThan(0);
    });

    it('full text match requires exact common or official name', () => {
      const result = countryService.getByName('Germany', true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c =>
        c.name.common.toLowerCase() === 'germany' ||
        c.name.official.toLowerCase() === 'germany'
      )).toBe(true);
    });

    it('returns empty array when nothing matches', () => {
      const result = countryService.getByName('zzznomatch');
      expect(result).toEqual([]);
    });
  });

  describe('getByCode', () => {
    it('matches by cca2 (case-insensitive)', () => {
      const result = countryService.getByCode('de');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('matches by cca3 (case-insensitive)', () => {
      const result = countryService.getByCode('DEU');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('matches by ccn3 numeric code', () => {
      const result = countryService.getByCode('276');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('returns empty array for unknown code', () => {
      expect(countryService.getByCode('ZZZ')).toEqual([]);
    });
  });

  describe('getByCodes', () => {
    it('returns multiple countries', () => {
      const result = countryService.getByCodes(['us', 'gb']);
      expect(result.length).toBe(2);
      const names = result.map(c => c.name.common);
      expect(names).toContain('United States');
      expect(names).toContain('United Kingdom');
    });

    it('deduplicates when same country matched by multiple codes', () => {
      const result = countryService.getByCodes(['de', 'DEU']);
      expect(result.length).toBe(1);
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run tests/unit/country.service.test.ts
```

Expected: FAIL — `Cannot find module '../../src/services/country.service'`

- [ ] **Step 3: Create `src/services/country.service.ts`**

```ts
import countriesRaw from '../data/countries.json';
import { Country } from '../types/country';

const countries: Country[] = countriesRaw as unknown as Country[];

class CountryService {
  getAll(): Country[] {
    return countries;
  }

  getByName(name: string, fullText = false): Country[] {
    const lower = name.toLowerCase();
    return countries.filter(c => {
      const common = c.name.common.toLowerCase();
      const official = c.name.official.toLowerCase();
      if (fullText) {
        return common === lower || official === lower;
      }
      return common.includes(lower) || official.includes(lower);
    });
  }

  getByCode(code: string): Country[] {
    const upper = code.toUpperCase();
    return countries.filter(c =>
      c.cca2.toUpperCase() === upper ||
      c.cca3.toUpperCase() === upper ||
      (c.ccn3 !== undefined && c.ccn3 === code) ||
      (c.cioc !== undefined && c.cioc.toUpperCase() === upper)
    );
  }

  getByCodes(codes: string[]): Country[] {
    const results: Country[] = [];
    const seen = new Set<string>();
    for (const code of codes) {
      for (const country of this.getByCode(code)) {
        if (!seen.has(country.cca3)) {
          seen.add(country.cca3);
          results.push(country);
        }
      }
    }
    return results;
  }

  getByCurrency(currency: string): Country[] {
    const lower = currency.toLowerCase();
    return countries.filter(c => {
      if (!c.currencies) return false;
      return Object.entries(c.currencies).some(
        ([key, val]) =>
          key.toLowerCase().includes(lower) ||
          val.name.toLowerCase().includes(lower)
      );
    });
  }

  getByDemonym(demonym: string): Country[] {
    const lower = demonym.toLowerCase();
    return countries.filter(c => {
      if (!c.demonyms) return false;
      return Object.values(c.demonyms).some(
        d => d.f.toLowerCase().includes(lower) || d.m.toLowerCase().includes(lower)
      );
    });
  }

  getByLanguage(lang: string): Country[] {
    const lower = lang.toLowerCase();
    return countries.filter(c => {
      if (!c.languages) return false;
      return Object.entries(c.languages).some(
        ([key, val]) =>
          key.toLowerCase().includes(lower) ||
          val.toLowerCase().includes(lower)
      );
    });
  }

  getByCapital(capital: string): Country[] {
    const lower = capital.toLowerCase();
    return countries.filter(c => {
      if (!c.capital) return false;
      return c.capital.some(cap => cap.toLowerCase().includes(lower));
    });
  }

  getByRegion(region: string): Country[] {
    const lower = region.toLowerCase();
    return countries.filter(c => c.region.toLowerCase() === lower);
  }

  getBySubregion(subregion: string): Country[] {
    const lower = subregion.toLowerCase();
    return countries.filter(c => c.subregion?.toLowerCase() === lower);
  }

  getByTranslation(translation: string): Country[] {
    const lower = translation.toLowerCase();
    return countries.filter(c => {
      if (
        c.name.common.toLowerCase().includes(lower) ||
        c.name.official.toLowerCase().includes(lower)
      ) return true;
      return Object.values(c.translations).some(
        t =>
          t.common.toLowerCase().includes(lower) ||
          t.official.toLowerCase().includes(lower)
      );
    });
  }

  getByIndependent(status: boolean): Country[] {
    return countries.filter(c => c.independent === status);
  }
}

export default new CountryService();
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run tests/unit/country.service.test.ts
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/services/country.service.ts tests/unit/country.service.test.ts
git commit -m "feat: add CountryService with core search methods"
```

---

## Task 5: CountryService — Remaining Search Methods (TDD)

**Files:**
- Modify: `tests/unit/country.service.test.ts`
- (No changes to service needed — all methods already implemented in Task 4)

- [ ] **Step 1: Add tests for remaining methods to `tests/unit/country.service.test.ts`**

Append these `describe` blocks inside the existing `describe('CountryService', ...)`:

```ts
  describe('getByCurrency', () => {
    it('finds Eurozone countries by currency code', () => {
      const result = countryService.getByCurrency('eur');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.currencies && 'EUR' in c.currencies)).toBe(true);
    });

    it('returns empty array for unknown currency', () => {
      expect(countryService.getByCurrency('zzz')).toEqual([]);
    });
  });

  describe('getByDemonym', () => {
    it('finds Germany by demonym "German"', () => {
      const result = countryService.getByDemonym('German');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
    });

    it('returns empty array for unknown demonym', () => {
      expect(countryService.getByDemonym('Zzznomatch')).toEqual([]);
    });
  });

  describe('getByLanguage', () => {
    it('finds German-speaking countries', () => {
      const result = countryService.getByLanguage('german');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
      expect(names).toContain('Austria');
    });

    it('returns empty array for unknown language', () => {
      expect(countryService.getByLanguage('zzznolang')).toEqual([]);
    });
  });

  describe('getByCapital', () => {
    it('finds Germany by capital Berlin', () => {
      const result = countryService.getByCapital('berlin');
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('Germany');
    });

    it('returns empty array for unknown capital', () => {
      expect(countryService.getByCapital('zzztown')).toEqual([]);
    });
  });

  describe('getByRegion', () => {
    it('returns all European countries', () => {
      const result = countryService.getByRegion('europe');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.region.toLowerCase() === 'europe')).toBe(true);
    });

    it('returns empty array for unknown region', () => {
      expect(countryService.getByRegion('zzzregion')).toEqual([]);
    });
  });

  describe('getBySubregion', () => {
    it('finds Western European countries', () => {
      const result = countryService.getBySubregion('western europe');
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.subregion?.toLowerCase() === 'western europe')).toBe(true);
    });

    it('returns empty array for unknown subregion', () => {
      expect(countryService.getBySubregion('zzzsubregion')).toEqual([]);
    });
  });

  describe('getByTranslation', () => {
    it('finds Germany via German translation "Deutschland"', () => {
      const result = countryService.getByTranslation('deutschland');
      expect(result.length).toBeGreaterThan(0);
      const names = result.map(c => c.name.common);
      expect(names).toContain('Germany');
    });

    it('returns empty array for unknown translation', () => {
      expect(countryService.getByTranslation('zzztranslation')).toEqual([]);
    });
  });

  describe('getByIndependent', () => {
    it('returns independent countries', () => {
      const result = countryService.getByIndependent(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.independent === true)).toBe(true);
    });

    it('returns non-independent territories', () => {
      const result = countryService.getByIndependent(false);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(c => c.independent === false)).toBe(true);
    });
  });
```

- [ ] **Step 2: Run tests to verify they all pass**

```bash
npx vitest run tests/unit/country.service.test.ts
```

Expected: all tests PASS (the service already implements all methods).

- [ ] **Step 3: Commit**

```bash
git add tests/unit/country.service.test.ts
git commit -m "test: add unit tests for all CountryService search methods"
```

---

## Task 6: Middleware

**Files:**
- Create: `src/middleware/fieldFilter.ts`
- Create: `src/middleware/errorHandler.ts`

- [ ] **Step 1: Create `src/middleware/fieldFilter.ts`**

```ts
import { Request, Response, NextFunction } from 'express';

function pick(
  obj: Record<string, unknown>,
  fields: string[]
): Record<string, unknown> {
  return fields.reduce((acc, key) => {
    if (key in obj) acc[key] = obj[key];
    return acc;
  }, {} as Record<string, unknown>);
}

export function fieldFilter(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.query.fields) {
    next();
    return;
  }

  const fields = (req.query.fields as string)
    .split(',')
    .map(f => f.trim())
    .filter(Boolean);

  const originalJson = res.json.bind(res);

  res.json = function (data: unknown): Response {
    if (Array.isArray(data)) {
      return originalJson(
        data.map(item => pick(item as Record<string, unknown>, fields))
      );
    }
    return originalJson(pick(data as Record<string, unknown>, fields));
  };

  next();
}
```

- [ ] **Step 2: Create `src/middleware/errorHandler.ts`**

```ts
import { Request, Response, NextFunction } from 'express';

interface AppError {
  status?: number;
  message?: string;
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ status: 404, message: 'Not Found' });
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  const status = err.status ?? 500;
  const message = err.message ?? 'Internal Server Error';
  res.status(status).json({ status, message });
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no output (no errors).

- [ ] **Step 4: Commit**

```bash
git add src/middleware/fieldFilter.ts src/middleware/errorHandler.ts
git commit -m "feat: add fieldFilter and errorHandler middleware"
```

---

## Task 7: App and Server Entry Point

**Files:**
- Create: `src/app.ts`
- Create: `src/server.ts`

- [ ] **Step 1: Create `src/app.ts`**

```ts
import express from 'express';
import { fieldFilter } from './middleware/fieldFilter';
import { notFound, errorHandler } from './middleware/errorHandler';
import routes from './routes/index';

const app = express();

app.use(express.json());
app.use(fieldFilter);
app.use('/v3.1', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
```

- [ ] **Step 2: Create `src/server.ts`**

```ts
import app from './app';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.listen(PORT, () => {
  console.log(`RESTCountries API running on http://localhost:${PORT}/v3.1`);
});
```

- [ ] **Step 3: Create `src/routes/index.ts` (stub — just enough to compile)**

```ts
import { Router } from 'express';

const router = Router();

export default router;
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no output (no errors).

- [ ] **Step 5: Commit**

```bash
git add src/app.ts src/server.ts src/routes/index.ts
git commit -m "feat: add Express app setup and server entry point"
```

---

## Task 8: Routes

**Files:**
- Create: `src/routes/all.route.ts`
- Create: `src/routes/name.route.ts`
- Create: `src/routes/alpha.route.ts`
- Create: `src/routes/currency.route.ts`
- Create: `src/routes/demonym.route.ts`
- Create: `src/routes/lang.route.ts`
- Create: `src/routes/capital.route.ts`
- Create: `src/routes/region.route.ts`
- Create: `src/routes/subregion.route.ts`
- Create: `src/routes/translation.route.ts`
- Create: `src/routes/independent.route.ts`
- Modify: `src/routes/index.ts`

- [ ] **Step 1: Create `src/routes/all.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/', (_req, res) => {
  res.json(countryService.getAll());
});

export default router;
```

- [ ] **Step 2: Create `src/routes/name.route.ts`**

```ts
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

- [ ] **Step 3: Create `src/routes/alpha.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

// GET /alpha?codes=us,gb,de
router.get('/', (req, res, next) => {
  const raw = req.query.codes as string | undefined;
  if (!raw) return next({ status: 400, message: 'Bad Request' });
  const codes = raw.split(',').map(c => c.trim()).filter(Boolean);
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

- [ ] **Step 4: Create `src/routes/currency.route.ts`**

```ts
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

- [ ] **Step 5: Create `src/routes/demonym.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:demonym', (req, res, next) => {
  const results = countryService.getByDemonym(req.params.demonym);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 6: Create `src/routes/lang.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:lang', (req, res, next) => {
  const results = countryService.getByLanguage(req.params.lang);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 7: Create `src/routes/capital.route.ts`**

```ts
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

- [ ] **Step 8: Create `src/routes/region.route.ts`**

```ts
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

- [ ] **Step 9: Create `src/routes/subregion.route.ts`**

```ts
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

- [ ] **Step 10: Create `src/routes/translation.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/:translation', (req, res, next) => {
  const results = countryService.getByTranslation(req.params.translation);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 11: Create `src/routes/independent.route.ts`**

```ts
import { Router } from 'express';
import countryService from '../services/country.service';

const router = Router();

router.get('/', (req, res, next) => {
  const raw = req.query.status as string | undefined;
  if (raw === undefined) return next({ status: 400, message: 'Bad Request' });
  const status = raw === 'true';
  const results = countryService.getByIndependent(status);
  if (!results.length) return next({ status: 404, message: 'Not Found' });
  res.json(results);
});

export default router;
```

- [ ] **Step 12: Replace `src/routes/index.ts` with all route mounts**

```ts
import { Router } from 'express';
import allRouter from './all.route';
import nameRouter from './name.route';
import alphaRouter from './alpha.route';
import currencyRouter from './currency.route';
import demonymRouter from './demonym.route';
import langRouter from './lang.route';
import capitalRouter from './capital.route';
import regionRouter from './region.route';
import subregionRouter from './subregion.route';
import translationRouter from './translation.route';
import independentRouter from './independent.route';

const router = Router();

router.use('/all', allRouter);
router.use('/name', nameRouter);
router.use('/alpha', alphaRouter);
router.use('/currency', currencyRouter);
router.use('/demonym', demonymRouter);
router.use('/lang', langRouter);
router.use('/capital', capitalRouter);
router.use('/region', regionRouter);
router.use('/subregion', subregionRouter);
router.use('/translation', translationRouter);
router.use('/independent', independentRouter);

export default router;
```

- [ ] **Step 13: Verify TypeScript compiles cleanly**

```bash
npx tsc --noEmit
```

Expected: no output (no errors).

- [ ] **Step 14: Commit**

```bash
git add src/routes/
git commit -m "feat: add all v3.1 route handlers"
```

---

## Task 9: Integration Tests

**Files:**
- Create: `tests/integration/routes.test.ts`

- [ ] **Step 1: Create `tests/integration/routes.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app';

describe('GET /v3.1/all', () => {
  it('returns 200 and a non-empty array', async () => {
    const res = await request(app).get('/v3.1/all');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(200);
  });

  it('?fields= filters response keys', async () => {
    const res = await request(app).get('/v3.1/all?fields=name,capital');
    expect(res.status).toBe(200);
    const first = res.body[0];
    expect(Object.keys(first)).toEqual(expect.arrayContaining(['name', 'capital']));
    expect(Object.keys(first).some(k => k !== 'name' && k !== 'capital')).toBe(false);
  });
});

describe('GET /v3.1/name/:name', () => {
  it('finds Germany by partial name', async () => {
    const res = await request(app).get('/v3.1/name/germany');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('returns 404 for unknown name', async () => {
    const res = await request(app).get('/v3.1/name/zzznomatch');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ status: 404, message: 'Not Found' });
  });

  it('?fullText=true does exact match', async () => {
    const res = await request(app).get('/v3.1/name/Germany?fullText=true');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });
});

describe('GET /v3.1/alpha/:code', () => {
  it('finds Germany by cca2 "de"', async () => {
    const res = await request(app).get('/v3.1/alpha/de');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('finds Germany by cca3 "DEU"', async () => {
    const res = await request(app).get('/v3.1/alpha/DEU');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });

  it('returns 404 for unknown code', async () => {
    const res = await request(app).get('/v3.1/alpha/ZZZ');
    expect(res.status).toBe(404);
  });
});

describe('GET /v3.1/alpha?codes=', () => {
  it('returns multiple countries', async () => {
    const res = await request(app).get('/v3.1/alpha?codes=us,gb');
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('United States');
    expect(names).toContain('United Kingdom');
  });

  it('returns 400 when codes param is missing', async () => {
    const res = await request(app).get('/v3.1/alpha');
    expect(res.status).toBe(400);
  });
});

describe('GET /v3.1/currency/:currency', () => {
  it('finds Eurozone countries by EUR', async () => {
    const res = await request(app).get('/v3.1/currency/eur');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('returns 404 for unknown currency', async () => {
    const res = await request(app).get('/v3.1/currency/zzz');
    expect(res.status).toBe(404);
  });
});

describe('GET /v3.1/demonym/:demonym', () => {
  it('finds countries by demonym "German"', async () => {
    const res = await request(app).get('/v3.1/demonym/German');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/lang/:lang', () => {
  it('finds German-speaking countries', async () => {
    const res = await request(app).get('/v3.1/lang/german');
    expect(res.status).toBe(200);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('Germany');
  });
});

describe('GET /v3.1/capital/:capital', () => {
  it('finds Germany by capital Berlin', async () => {
    const res = await request(app).get('/v3.1/capital/berlin');
    expect(res.status).toBe(200);
    expect(res.body[0].name.common).toBe('Germany');
  });
});

describe('GET /v3.1/region/:region', () => {
  it('returns European countries', async () => {
    const res = await request(app).get('/v3.1/region/europe');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/subregion/:subregion', () => {
  it('returns Western European countries', async () => {
    const res = await request(app).get('/v3.1/subregion/western%20europe');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /v3.1/translation/:translation', () => {
  it('finds Germany via "deutschland"', async () => {
    const res = await request(app).get('/v3.1/translation/deutschland');
    expect(res.status).toBe(200);
    const names = res.body.map((c: { name: { common: string } }) => c.name.common);
    expect(names).toContain('Germany');
  });
});

describe('GET /v3.1/independent', () => {
  it('returns independent countries when status=true', async () => {
    const res = await request(app).get('/v3.1/independent?status=true');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('returns 400 when status param is missing', async () => {
    const res = await request(app).get('/v3.1/independent');
    expect(res.status).toBe(400);
  });
});

describe('Unknown routes', () => {
  it('returns 404 for unmatched path', async () => {
    const res = await request(app).get('/v3.1/unknown');
    expect(res.status).toBe(404);
  });
});
```

- [ ] **Step 2: Run all tests**

```bash
npx vitest run
```

Expected: all unit and integration tests PASS.

- [ ] **Step 3: Commit**

```bash
git add tests/integration/routes.test.ts
git commit -m "test: add integration tests for all v3.1 routes"
```

---

## Task 10: Final Build Verification

**Files:** none

- [ ] **Step 1: Run the full test suite**

```bash
npx vitest run
```

Expected: all tests PASS with no failures.

- [ ] **Step 2: Run a production build**

```bash
npm run build
```

Expected: `dist/` directory created with no TypeScript errors.

- [ ] **Step 3: Smoke-test the built server**

```bash
node dist/server.js &
sleep 1
curl -s http://localhost:3000/v3.1/name/germany | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log(d[0].name.common)"
kill %1
```

Expected output: `Germany`

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore: verify production build passes"
```

---

## Spec Coverage Checklist

| Spec requirement | Task |
|-----------------|------|
| Node.js 20+ / TypeScript 5+ / Express 4 | Task 1 |
| Vitest + supertest | Task 1 |
| `src/data/countries.json` from GitLab repo | Task 2 |
| `Country` interface with all 35 fields | Task 3 |
| `CountryService` singleton with 12 methods | Task 4 + 5 |
| `getAll` | Task 4 |
| `getByName` (partial + fullText) | Task 4 |
| `getByCode` (cca2/cca3/ccn3/cioc) | Task 4 |
| `getByCodes` (dedup) | Task 4 |
| `getByCurrency` | Task 4 |
| `getByDemonym` | Task 4 |
| `getByLanguage` | Task 4 |
| `getByCapital` | Task 4 |
| `getByRegion` | Task 4 |
| `getBySubregion` | Task 4 |
| `getByTranslation` | Task 4 |
| `getByIndependent` | Task 4 |
| `fieldFilter` middleware | Task 6 |
| `errorHandler` + `notFound` middleware | Task 6 |
| `app.ts` (no listen) | Task 7 |
| `server.ts` (PORT env var) | Task 7 |
| All 12 route files | Task 8 |
| `routes/index.ts` mounting under `/v3.1` | Task 8 |
| `/all?fields=` field filtering | Task 8 + 9 |
| 404 for unknown name/code/etc. | Task 8 + 9 |
| 400 for missing required query params | Task 8 + 9 |
| Unit tests for CountryService | Task 4 + 5 |
| Integration tests via supertest | Task 9 |
| `dev`, `build`, `start`, `test`, `test:watch` scripts | Task 1 |

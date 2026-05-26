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
    expect(res.body.name).toBe('Germany');
  });

  it('finds Germany by alpha3Code "DEU"', async () => {
    const res = await request(app).get('/v2/alpha/DEU');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Germany');
  });

  it('returns a single object (not an array)', async () => {
    const res = await request(app).get('/v2/alpha/de');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(false);
    expect(res.body.name).toBe('Germany');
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
    expect(names).toContain('United States of America');
    expect(names).toContain('United Kingdom of Great Britain and Northern Ireland');
  });

  it('returns 400 when codes param is missing', async () => {
    const res = await request(app).get('/v2/alpha');
    expect(res.status).toBe(400);
  });
});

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
  it('returns Central European countries', async () => {
    const res = await request(app).get('/v2/subregion/central%20europe');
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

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
    expect(names).toContain('United States of America');
    expect(names).toContain('United Kingdom of Great Britain and Northern Ireland');
  });

  it('returns 400 when codes param is missing', async () => {
    const res = await request(app).get('/v2/alpha');
    expect(res.status).toBe(400);
  });
});
